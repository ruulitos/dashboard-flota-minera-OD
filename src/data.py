"""Carga, validación y limpieza de la base. Se ejecuta una sola vez por corrida."""
from functools import lru_cache

import numpy as np
import pandas as pd

from . import config as cfg
from . import rules

HORAS_POR_ESTADO = [
    "horas_fuera_servicio_prog", "horas_fuera_servicio_no_prog",
    "horas_demora_prog", "horas_demora_no_prog",
    "horas_perdidas_operacionales", "horas_efectivas",
]
SENSORES = ["temp_motor_prom_c", "temp_motor_max_c", "vibracion_mm_s", "presion_aceite_bar"]


@lru_cache(maxsize=1)
def cargar_hojas():
    """Lee del Excel todas las hojas menos Diario (que se lee del CSV, más rápido)."""
    nombres = ["Fallas", "Equipos", "KPI_Mensual", "KPI_Equipo_Anio", "Hallazgos", "Supuestos"]
    hojas = pd.read_excel(cfg.EXCEL, sheet_name=nombres)
    hojas["Fallas"]["fecha_inicio"] = pd.to_datetime(hojas["Fallas"]["fecha_inicio"])
    return hojas


@lru_cache(maxsize=1)
def cargar_diario():
    """Lee el diario, limpia los sensores y agrega las columnas derivadas."""
    diario = pd.read_csv(cfg.CSV_DIARIO, encoding="utf-8-sig", parse_dates=["fecha"])
    diario = ordenar_por_equipo(diario)
    diario = limpiar_sensores(diario)
    return rules.agregar_reglas(diario)


def ordenar_por_equipo(diario):
    """Ordena por equipo (agrupados por tipo) y fecha: los cálculos por ventana lo necesitan."""
    orden_tipo = diario["tipo_equipo"].map({t: i for i, t in enumerate(cfg.TIPOS)})
    return (diario.assign(_orden=orden_tipo)
            .sort_values(["_orden", "id_equipo", "fecha"])
            .drop(columns="_orden").reset_index(drop=True))


def limpiar_sensores(diario):
    """Con el motor detenido todo el día el sensor no mide al equipo: se deja como NaN."""
    diario = diario.copy()
    diario["motor_detenido"] = diario["horas_operacion_motor"] == 0
    diario[SENSORES] = diario[SENSORES].astype(float)
    diario.loc[diario["motor_detenido"], SENSORES] = np.nan
    return diario


def validar(diario, fallas):
    """Revisa la integridad de la base. Devuelve una lista de controles con su resultado."""
    suma_horas = diario[HORAS_POR_ESTADO].sum(axis=1)
    inicios = diario.loc[diario["inicio_falla"] == 1, "id_falla"]
    controles = [
        ("Filas diarias = 38 equipos × 1.096 días", len(diario) == cfg.N_EQUIPOS * cfg.N_DIAS),
        ("38 equipos distintos", diario["id_equipo"].nunique() == cfg.N_EQUIPOS),
        ("Sin duplicados por fecha y equipo", not diario.duplicated(["fecha", "id_equipo"]).any()),
        ("Las horas por estado suman 24 cada día", bool((suma_horas - 24).abs().max() < 0.01)),
        ("1.425 fallas, sin ID repetido", len(fallas) == cfg.N_FALLAS and fallas["id_falla"].is_unique),
        ("Cada falla enlaza con su día de inicio", set(inicios) == set(fallas["id_falla"])),
    ]
    return [{"control": nombre, "ok": bool(ok)} for nombre, ok in controles]
