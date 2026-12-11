"""HU11: probabilidad de que un equipo inicie una falla en los próximos 3 días.

Solo usa información disponible hasta el día t. Entrena con 2023–2024 y evalúa en 2025.
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import average_precision_score

from . import backtest as bt
from . import config as cfg

VENTANA = 3
SENSORES = {"temp_motor_max_c": "Temperatura máx.", "vibracion_mm_s": "Vibración",
            "presion_aceite_bar": "Presión de aceite"}


def dias_desde(evento, fecha, equipo):
    """Días transcurridos desde el último evento (NaN si todavía no ha ocurrido ninguno)."""
    ultima = fecha.where(evento).groupby(equipo).ffill()
    return (fecha - ultima).dt.days


def pendiente(serie, equipo, dias=7):
    """Pendiente de la recta ajustada a los últimos `dias` valores (unidades por día)."""
    x = np.arange(dias) - (dias - 1) / 2
    rellena = serie.groupby(equipo).ffill()
    partes = [rellena.groupby(equipo).shift(dias - 1 - i) * x[i] for i in range(dias)]
    return sum(partes) / (x ** 2).sum()


def construir_variables(d):
    """Tabla de variables explicativas; ninguna mira más allá del día t."""
    eq = d["id_equipo"]
    X = pd.DataFrame(index=d.index)
    for col, nombre in SENSORES.items():
        X[nombre + " (hoy)"] = d[col]
        for n in (3, 7):
            X[f"{nombre} (media {n} d)"] = (d[col].groupby(eq).rolling(n, min_periods=1).mean()
                                            .reset_index(level=0, drop=True))
        X[f"{nombre} (pendiente 7 d)"] = pendiente(d[col], eq)
    X["Días seguidos en alerta"] = d["dias_en_alerta"]
    X["Alerta de temperatura"] = d["alerta_temp"]
    X["Alerta de vibración"] = d["alerta_vibracion"]
    X["Alerta de presión"] = d["alerta_presion"]
    X["Edad del equipo"] = d["edad_anios"]
    X["Días desde la última falla"] = dias_desde(d["inicio_falla"] == 1, d["fecha"], eq)
    X["Días desde la última mantención"] = dias_desde(d["tipo_mantencion_prog"].notna(), d["fecha"], eq)
    X["Temperatura ambiente"] = d["temp_ambiente_c"]
    for tipo in cfg.TIPOS:
        X["Tipo: " + tipo] = (d["tipo_equipo"] == tipo).astype(int)
    return X


def curva(d, puntaje, filtro, umbrales):
    """Precisión y cobertura en 2025 para distintos umbrales de probabilidad."""
    puntos = []
    for u in umbrales:
        r = bt.evaluar(d, puntaje >= u, VENTANA, filtro)
        if r["alertas"] >= 20:            # con menos alertas la precisión es puro ruido
            puntos.append(resumen(r))
    return puntos


def resumen(r):
    return {"precision": round(bt.precision(r), 1), "cobertura": round(bt.cobertura(r), 1),
            "alertas": r["alertas"], "alertas_dia": round(r["alertas"] / r["dias"], 2)}


def entrenar_y_evaluar(d):
    """Entrena una vez y devuelve probabilidades, comparación con la regla e importancias."""
    X = construir_variables(d)
    y = bt.falla_proxima(d, VENTANA).astype(int)
    operativo = d["estado_dia"] != "Falla no programada"
    # Se descartan los últimos 3 días de cada período: su etiqueta mira al período siguiente
    entrena = operativo & (d["fecha"] <= "2024-12-28")
    prueba = d["fecha"].between("2025-01-01", "2025-12-28")

    modelo = HistGradientBoostingClassifier(class_weight="balanced", learning_rate=0.05, max_iter=200,
                                            max_leaf_nodes=15, min_samples_leaf=60,
                                            l2_regularization=1.0, random_state=42)
    modelo.fit(X[entrena], y[entrena])
    prob = pd.Series(modelo.predict_proba(X)[:, 1], index=d.index)
    prob[~operativo] = np.nan

    # Misma vara para ambos: las alertas en días de falla no cuentan para ninguno
    reglas = {}
    sin_falla_hoy = d["inicio_falla"] == 0
    todas = pd.Series(True, index=d.index)
    for nombre, nivel, persistencia, extra in [
            ("Regla del informe (amarillo o rojo)", 1, 1, todas),
            ("Regla con 2 días seguidos", 1, 2, todas),
            ("Regla ajustada (omite equipos que ya fallaron hoy)", 1, 1, sin_falla_hoy)]:
        alerta = bt.alerta_segun_regla(d, nivel, persistencia) & operativo & extra
        r = bt.evaluar(d, alerta, VENTANA, prueba)
        corte = prob[prueba].nlargest(r["alertas"]).min()      # mismo número de alertas
        m = bt.evaluar(d, prob >= corte, VENTANA, prueba)
        reglas[nombre] = {"regla": resumen(r), "modelo": resumen(m), "corte": round(float(corte), 3)}

    evalua = prueba & operativo
    imp = permutation_importance(modelo, X[evalua], y[evalua], scoring="average_precision",
                                 n_repeats=5, random_state=42)
    orden = np.argsort(imp.importances_mean)[::-1][:12]
    umbrales = prob[evalua].quantile(np.linspace(0.5, 0.998, 60)).unique()
    return prob, {
        "curva": curva(d, prob, prueba, umbrales), "comparacion": reglas,
        "ap_modelo": round(average_precision_score(y[evalua], prob[evalua]), 3),
        "ap_azar": round(float(y[evalua].mean()), 3),
        "n_entrena": int(entrena.sum()), "n_prueba": int(evalua.sum()),
        "importancia": [[X.columns[i], round(float(imp.importances_mean[i]), 4)] for i in orden],
    }
