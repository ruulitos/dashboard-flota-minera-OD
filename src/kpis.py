"""Indicadores de mantenimiento. Los porcentajes son SIEMPRE cociente de sumas."""
import numpy as np
import pandas as pd

from . import config as cfg


def disponibilidad(d):
    """Disponibilidad mecánica (%) = horas disponibles / horas nominales."""
    return 100 * d["horas_disponibles"].sum() / d["horas_nominales"].sum()


def utilizacion(d):
    """Utilización (%) = horas efectivas / horas disponibles."""
    return 100 * d["horas_efectivas"].sum() / d["horas_disponibles"].sum()


def uebd(d):
    """UEBD (%) = horas efectivas / horas nominales."""
    return 100 * d["horas_efectivas"].sum() / d["horas_nominales"].sum()


def mtbf(d):
    """Tiempo medio entre fallas (h). Sin fallas no se puede calcular: devuelve None."""
    fallas = d["inicio_falla"].sum()
    return d["horas_disponibles"].sum() / fallas if fallas else None


def mttr(d):
    """Tiempo medio de reparación (h)."""
    fallas = d["inicio_falla"].sum()
    return d["horas_fuera_servicio_no_prog"].sum() / fallas if fallas else None


def disponibilidad_7d(diario, equipo, fecha):
    """Disponibilidad de un equipo en los 7 días que terminan en la fecha dada."""
    fecha = pd.Timestamp(fecha)
    ventana = diario["fecha"].between(fecha - pd.Timedelta(days=6), fecha)
    return disponibilidad(diario[(diario["id_equipo"] == equipo) & ventana])


def semanas_por_color(diario):
    """% de semanas-equipo (semana calendario) en verde, amarillo y rojo por disponibilidad."""
    semana = diario["fecha"].dt.to_period("W")
    horas = diario.groupby(["id_equipo", semana])[["horas_disponibles", "horas_nominales"]].sum()
    pct = 100 * horas["horas_disponibles"] / horas["horas_nominales"]
    u = cfg.UMBRALES["disponibilidad"]
    return {"verde": 100 * (pct >= u["verde"]).mean(),
            "amarillo": 100 * ((pct < u["verde"]) & (pct >= u["rojo"])).mean(),
            "rojo": 100 * (pct < u["rojo"]).mean()}


# ---------------------------------------------------------------- página 7
TRAMOS_EDAD = ["0–3", "4–6", "7+"]
USOS = {"Efectivo": ["horas_efectivas"],
        "Demoras": ["horas_demora_prog", "horas_demora_no_prog"],
        "Pérdidas operacionales": ["horas_perdidas_operacionales"],
        "Fuera de servicio no programado": ["horas_fuera_servicio_no_prog"],
        "Mantención programada": ["horas_fuera_servicio_prog"]}


def uso_del_tiempo(d):
    """Horas y % del tiempo nominal por tipo de uso."""
    total = d["horas_nominales"].sum()
    horas = {nombre: d[cols].sum().sum() for nombre, cols in USOS.items()}
    return [{"uso": n, "horas": round(h), "pct": round(100 * h / total, 2)} for n, h in horas.items()]


def por_tramo_edad(d):
    """Fallas por equipo-año y disponibilidad según la parte entera de la edad."""
    tramo = pd.cut(np.floor(d["edad_anios"]), [-1, 3, 6, 99], labels=TRAMOS_EDAD)
    filas = []
    for nombre, g in d.groupby(tramo, observed=True):
        filas.append({"tramo": nombre, "equipo_anios": round(len(g) / 365.25, 1),
                      "fallas_equipo_anio": round(g["inicio_falla"].sum() / (len(g) / 365.25), 2),
                      "disponibilidad": round(disponibilidad(g), 2)})
    return filas


def estacionalidad(d):
    """Fallas por cada mil equipo-días, por mes y por estación."""
    por_mes = 1000 * d.groupby("mes")["inicio_falla"].mean()
    por_estacion = 1000 * d.groupby("estacion")["inicio_falla"].mean()
    verano = d["estacion"] == "Verano"
    resto = 1000 * d.loc[~verano, "inicio_falla"].mean()
    return {"mes": [round(v, 2) for v in por_mes],
            "estacion": {k: round(v, 2) for k, v in por_estacion.items()},
            "verano_vs_resto_pct": round(100 * (por_estacion["Verano"] / resto - 1), 1)}


OLA_INICIO, OLA_FIN = "2024-01-10", "2024-02-20"   # días con temperatura ambiente anómala en la base


def ola_de_calor(diario, fallas):
    """Ola de calor de 2024 en CAEX: temperatura ambiente y fallas frente a lo habitual."""
    caex = diario[diario["tipo_equipo"] == "CAEX"]
    evento = caex["fecha"].between(OLA_INICIO, OLA_FIN)
    dia = caex["fecha"].dt.strftime("%m-%d")
    mismas_fechas = (caex["anio"] != 2024) & dia.between(OLA_INICIO[5:], OLA_FIN[5:])
    f = fallas[(fallas["tipo_equipo"] == "CAEX") & fallas["fecha_inicio"].between(OLA_INICIO, OLA_FIN)]
    termicas = f["sistema_afectado"].isin(["Motor", "Refrigeración"]).mean()
    mensual = caex.groupby(caex["fecha"].dt.strftime("%Y-%m"))
    return {"fallas_evento": len(f),
            "temp_evento": round(caex.loc[evento, "temp_ambiente_c"].mean(), 1),
            "temp_otros_anios": round(caex.loc[mismas_fechas, "temp_ambiente_c"].mean(), 1),
            "tasa_evento": round(1000 * caex.loc[evento, "inicio_falla"].mean(), 1),
            "tasa_promedio": round(1000 * caex["inicio_falla"].mean(), 1),
            "pct_motor_refrigeracion": round(100 * termicas, 1),
            "meses": list(mensual.groups),
            "temp_mes": [round(v, 1) for v in mensual["temp_ambiente_c"].mean()],
            "tasa_mes": [round(1000 * v, 1) for v in mensual["inicio_falla"].mean()]}


def caex_por_modelo(diario):
    """Disponibilidad, fallas por equipo-año y consumo por hora de motor de cada modelo CAEX."""
    filas = []
    for modelo, g in diario[diario["tipo_equipo"] == "CAEX"].groupby("modelo"):
        filas.append({"modelo": modelo, "equipos": int(g["id_equipo"].nunique()),
                      "disponibilidad": round(disponibilidad(g), 2),
                      "fallas_equipo_anio": round(g["inicio_falla"].sum() / (len(g) / 365.25), 2),
                      "consumo_l_h": round(g["combustible_l"].sum() / g["horas_operacion_motor"].sum(), 1)})
    return filas


def efecto_overhaul(diario, dias=150):
    """Tasa de fallas 150 días antes y después del overhaul, y disponibilidad semana a semana."""
    partes = []
    for _, g in diario.groupby("id_equipo"):
        dias_oh = g.loc[g["tipo_mantencion_prog"] == "Overhaul", "fecha"]
        if dias_oh.empty:
            continue
        inicio, fin = dias_oh.min(), dias_oh.max()
        relativo = np.where(g["fecha"] < inicio, (g["fecha"] - inicio).dt.days,
                            np.where(g["fecha"] > fin, (g["fecha"] - fin).dt.days, 0))
        partes.append(g.assign(dia_rel=relativo))
    oh = pd.concat(partes)
    antes, despues = oh["dia_rel"].between(-dias, -1), oh["dia_rel"].between(1, dias)
    durante = oh["dia_rel"] == 0
    cerca = oh[oh["dia_rel"].between(-84, 154)]
    semana = np.sign(cerca["dia_rel"]) * np.ceil(cerca["dia_rel"].abs() / 7)
    horas = cerca.groupby(semana)[["horas_disponibles", "horas_nominales"]].sum()
    tasa = lambda m: round(1000 * oh.loc[m, "inicio_falla"].mean(), 1)
    return {"equipos": len(partes), "tasa_antes": tasa(antes), "tasa_despues": tasa(despues),
            "disp_durante": round(disponibilidad(oh[durante]), 1),
            "disp_antes": round(disponibilidad(oh[antes]), 1),
            "disp_despues": round(disponibilidad(oh[despues]), 1),
            "semana": [int(s) for s in horas.index],
            "disp_semana": [round(v, 1) for v in 100 * horas["horas_disponibles"] / horas["horas_nominales"]]}
