"""Reglas de negocio: estado final del equipo, días seguidos en alerta y acción sugerida."""
import numpy as np

from . import config as cfg

# Código que viaja al HTML: 0 normal, 1 amarillo, 2 rojo, 3 en falla
ESTADOS = ["normal", "amarillo", "rojo", "falla"]
SENSOR_POR_COLUMNA = {
    "alerta_vibracion": "vibracion",
    "alerta_presion": "presion",
    "alerta_temp": "temperatura",
}


def estado_final(diario):
    """En falla prima siempre sobre el semáforo de sensores."""
    en_falla = diario["estado_dia"] == "Falla no programada"
    return np.where(en_falla, 3, diario["semaforo_sensores"])


def dias_seguidos(condicion, equipo):
    """Cuenta días consecutivos en que se cumple la condición; vuelve a 0 cuando se corta."""
    cortes = (~condicion).groupby(equipo).cumsum()          # cada día normal abre un bloque nuevo
    return condicion.astype(int).groupby([equipo, cortes]).cumsum()


def agregar_reglas(diario):
    """Agrega al diario las columnas que usan todas las páginas."""
    diario = diario.copy()
    diario["estado_final"] = estado_final(diario)
    diario["dias_en_alerta"] = dias_seguidos(diario["semaforo_sensores"] >= 1, diario["id_equipo"])
    return diario


def accion_sugerida(fila):
    """Texto de la acción sugerida para una fila del diario (sugerencia, validar con mantención)."""
    if fila["estado_final"] == 3:
        return cfg.ACCIONES["falla"]
    sensores = [s for col, s in SENSOR_POR_COLUMNA.items() if fila[col] >= 1]
    if not sensores:
        return ""
    texto = " · ".join(cfg.ACCIONES[s] for s in sensores)
    es_prioritario = fila["estado_final"] == 2 or fila["dias_en_alerta"] >= 2
    return f"PRIORITARIO: {texto}" if es_prioritario else texto
