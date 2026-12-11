"""Backtest de las alertas: ¿cuántas terminaron en falla y cuántas fallas avisaron?

Definiciones (las mismas del informe):
- Precisión: de los días-equipo en alerta (sin contar días 'Falla no programada'),
  % en que el MISMO equipo inicia una falla entre t+1 y t+ventana.
- Cobertura: de los días en que inicia una falla, % que tuvo alerta entre t-ventana y t-1.
"""
import pandas as pd

from . import config as cfg
from .rules import dias_seguidos


def falla_proxima(diario, ventana):
    """True si el equipo inicia una falla en alguno de los días t+1 … t+ventana."""
    por_equipo = diario.groupby("id_equipo")["inicio_falla"]
    return pd.concat([por_equipo.shift(-k, fill_value=0) for k in range(1, ventana + 1)], axis=1).max(axis=1) == 1


def alerta_previa(alerta, equipo, ventana):
    """True si hubo alerta en alguno de los días t-ventana … t-1."""
    por_equipo = alerta.astype(int).groupby(equipo)
    return pd.concat([por_equipo.shift(k, fill_value=0) for k in range(1, ventana + 1)], axis=1).max(axis=1) == 1


def alerta_segun_regla(diario, nivel=1, persistencia=1):
    """Alerta activa si el semáforo lleva `persistencia` días seguidos en `nivel` o más."""
    return dias_seguidos(diario["semaforo_sensores"] >= nivel, diario["id_equipo"]) >= persistencia


def evaluar(diario, alerta, ventana=3, filtro=None):
    """Precisión, cobertura y matriz de confusión de una serie de alertas (True/False)."""
    futura = falla_proxima(diario, ventana)
    avisada = alerta_previa(alerta, diario["id_equipo"], ventana)
    filtro = pd.Series(True, index=diario.index) if filtro is None else filtro
    universo = filtro & (diario["estado_dia"] != "Falla no programada")
    inicio = filtro & (diario["inicio_falla"] == 1)
    con, sin = universo & alerta, universo & ~alerta
    return {
        "alertas": int(con.sum()), "aciertos": int((con & futura).sum()),
        "sin_alerta": int(sin.sum()), "sin_alerta_con_falla": int((sin & futura).sum()),
        "fallas": int(inicio.sum()), "fallas_avisadas": int((inicio & avisada).sum()),
        "dias": int(diario.loc[filtro, "fecha"].nunique()),
    }


def pct(parte, total):
    """Porcentaje seguro: None si el denominador es 0."""
    return 100 * parte / total if total else None


def precision(r):
    return pct(r["aciertos"], r["alertas"])


def cobertura(r):
    return pct(r["fallas_avisadas"], r["fallas"])


def linea_base(r):
    """Tasa de falla en 3 días cuando NO hay alerta, y en un día cualquiera (azar)."""
    azar = pct(r["aciertos"] + r["sin_alerta_con_falla"], r["alertas"] + r["sin_alerta"])
    return {"sin_alerta": pct(r["sin_alerta_con_falla"], r["sin_alerta"]), "azar": azar}


def barrido(diario):
    """Evalúa todas las combinaciones tipo × nivel × persistencia × ventana para el HTML."""
    resultado = {}
    filtros = {"Todos": pd.Series(True, index=diario.index)}
    filtros.update({t: diario["tipo_equipo"] == t for t in cfg.TIPOS})
    for nivel in cfg.NIVELES:
        for persistencia in cfg.PERSISTENCIAS:
            alerta = alerta_segun_regla(diario, nivel, persistencia)
            for ventana in cfg.VENTANAS:
                for tipo, filtro in filtros.items():
                    resultado[f"{tipo}|{nivel}|{persistencia}|{ventana}"] = evaluar(diario, alerta, ventana, filtro)
    return resultado


def cobertura_por_sistema(diario, fallas, nivel=1, persistencia=1):
    """Fallas y fallas avisadas por sistema, para cada tipo de equipo y ventana."""
    alerta = alerta_segun_regla(diario, nivel, persistencia)
    sistema = fallas.set_index("id_falla")["sistema_afectado"]
    filas = []
    for ventana in cfg.VENTANAS:
        avisada = alerta_previa(alerta, diario["id_equipo"], ventana)
        inicios = diario.loc[diario["inicio_falla"] == 1, ["id_falla", "tipo_equipo"]].copy()
        inicios["avisada"] = avisada[inicios.index].astype(int)
        inicios["sistema"] = inicios["id_falla"].map(sistema)
        tabla = inicios.groupby(["tipo_equipo", "sistema"])["avisada"].agg(["size", "sum"]).reset_index()
        filas += [[nivel, persistencia, ventana, t, s, int(n), int(a)]
                  for t, s, n, a in tabla.itertuples(index=False)]
    return filas


def acierto_por_dias_seguidos(diario, ventana=3, tope=5):
    """Precisión según cuántos días seguidos lleva la alerta, SIN contar los días en que
    la falla ya empezó (esas alertas no anticipan nada: el equipo ya está fallando)."""
    vigente = ((diario["semaforo_sensores"] >= 1) & (diario["inicio_falla"] == 0)
               & (diario["estado_dia"] != "Falla no programada"))
    futura = falla_proxima(diario, ventana)[vigente]
    dias = diario.loc[vigente, "dias_en_alerta"].clip(upper=tope)
    tabla = futura.groupby(dias).agg(["mean", "size"])
    return {"dias": [int(i) for i in tabla.index], "precision": (100 * tabla["mean"]).round(1).tolist(),
            "alertas": tabla["size"].tolist(), "precision_total": round(100 * futura.mean(), 1)}
