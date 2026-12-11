"""Calcula todo en Python y deja los resultados en datos/*.js para el dashboard HTML.

Uso:  python generar_datos.py
Los archivos son .js (no .json) para que el tablero también abra con doble clic, sin servidor.
"""
import json

import numpy as np

from src import backtest as bt
from src import config as cfg
from src import data, kpis, model


def enteros(serie, escala=1):
    """Columna como enteros (valor × escala); los vacíos quedan como null."""
    return [None if v != v else int(round(v * escala)) for v in serie.astype(float)]


def texto_codigos(serie):
    """Columna de códigos 0–3 como un solo texto: un carácter por día."""
    return "".join(str(int(v)) for v in serie)


def tabla_diaria(d, prob):
    """Columnas diarias que el HTML necesita, ordenadas por equipo y fecha."""
    return {
        "disponibles": enteros(d["horas_disponibles"], 100),
        "efectivas": enteros(d["horas_efectivas"], 100),
        "no_prog": enteros(d["horas_fuera_servicio_no_prog"], 100),
        "temperatura": enteros(d["temp_motor_max_c"], 100),
        "vibracion": enteros(d["vibracion_mm_s"], 100),
        "presion": enteros(d["presion_aceite_bar"], 100),
        "combustible": enteros(d["nivel_combustible_pct"], 100),
        "dias_alerta": enteros(d["dias_en_alerta"]),
        "prob": enteros(prob, 1000),
        "estado": texto_codigos(d["estado_final"]),
        "al_temperatura": texto_codigos(d["alerta_temp"]),
        "al_vibracion": texto_codigos(d["alerta_vibracion"]),
        "al_presion": texto_codigos(d["alerta_presion"]),
    }


def lista_fallas(f):
    """Una fila por falla con los campos que muestran las páginas."""
    f = f.sort_values(["fecha_inicio", "id_equipo"])
    return [{"id": r.id_falla, "eq": r.id_equipo, "f": r.fecha_inicio.strftime("%Y-%m-%d"), "t": r.turno,
             "s": r.sistema_afectado, "h": r.duracion_h, "av": int(r.tuvo_alerta_previa),
             "da": int(r.dias_alerta_previa), "rep": int(r.costo_repuestos_usd), "mo": int(r.costo_mano_obra_usd),
             "urg": int(r.sobrecosto_urgencia_usd), "prod": int(r.costo_perdida_produccion_usd),
             "c": int(r.costo_total_usd), "dr": r.tiempo_deteccion_reactivo_h,
             "dm": r.tiempo_deteccion_monitoreo_est_h} for r in f.itertuples()]


def lista_mantenciones(d):
    """Mantenciones programadas: [equipo, fecha, tipo, costo directo]."""
    m = d[d["tipo_mantencion_prog"].notna()]
    return [[r.id_equipo, r.fecha.strftime("%Y-%m-%d"), r.tipo_mantencion_prog, int(r.costo_mantencion_prog_usd)]
            for r in m.itertuples()]


def lista_equipos(d, equipos):
    """Ficha maestra en el mismo orden del diario (la posición es el índice del equipo)."""
    ficha = equipos.set_index("id_equipo")
    return [{"id": i, "tipo": ficha.at[i, "tipo_equipo"], "marca": ficha.at[i, "marca"],
             "modelo": ficha.at[i, "modelo"], "anio": int(ficha.at[i, "anio_ingreso"]),
             "ingreso": str(ficha.at[i, "fecha_ingreso"])[:10]} for i in d["id_equipo"].unique()]


def kpi_mensual(k):
    """Disponibilidad y horas no programadas por mes: se suman horas, no se promedian %."""
    filas = {}
    for tipo in ["Todos"] + cfg.TIPOS:
        g = k if tipo == "Todos" else k[k["tipo_equipo"] == tipo]
        s = g.groupby("periodo")[["h_disp", "horas_nominales", "h_fnp", "fallas"]].sum()
        filas[tipo] = {"mes": list(s.index), "disp": (100 * s["h_disp"] / s["horas_nominales"]).round(2).tolist(),
                       "no_prog": s["h_fnp"].round(1).tolist(), "fallas": s["fallas"].astype(int).tolist()}
    return filas


def analisis_flota(d, f):
    """Resultados de la página 7, para la flota completa y para cada tipo."""
    por_tipo = {}
    for tipo in ["Todos"] + cfg.TIPOS:
        g = d if tipo == "Todos" else d[d["tipo_equipo"] == tipo]
        por_tipo[tipo] = {"uso": kpis.uso_del_tiempo(g), "edad": kpis.por_tramo_edad(g),
                          "estacion": kpis.estacionalidad(g)}
    return {"por_tipo": por_tipo, "ola": kpis.ola_de_calor(d, f),
            "caex": kpis.caex_por_modelo(d), "overhaul": kpis.efecto_overhaul(d)}


def a_python(o):
    """Convierte números de numpy a números normales para poder escribir el JSON."""
    if isinstance(o, np.generic):
        return o.item()
    raise TypeError(type(o))


def escribir(nombre, variable, contenido):
    """Guarda un archivo .js con una sola variable global."""
    cfg.CARPETA_SALIDA.mkdir(exist_ok=True)
    ruta = cfg.CARPETA_SALIDA / nombre
    texto = json.dumps(contenido, ensure_ascii=False, separators=(",", ":"), default=a_python, allow_nan=False)
    ruta.write_text(f"// Generado por generar_datos.py. No editar a mano.\nwindow.{variable}={texto};\n", encoding="utf-8")
    print(f"  {ruta.name}: {ruta.stat().st_size / 1e6:.2f} MB")


def main():
    print("Cargando y validando la base…")
    d, hojas = data.cargar_diario(), data.cargar_hojas()
    f = hojas["Fallas"]
    controles = data.validar(d, f)
    for c in controles:
        print("  ", "OK   " if c["ok"] else "ERROR", c["control"])

    print("Entrenando el modelo (2023–2024) y evaluando en 2025…")
    prob, modelo = model.entrenar_y_evaluar(d)

    print("Escribiendo datos para el HTML…")
    escribir("flota.js", "FLOTA", {
        "config": {"umbrales": cfg.UMBRALES, "colores": cfg.COLORES, "acciones": cfg.ACCIONES, "tipos": cfg.TIPOS,
                   "backtest": cfg.BACKTEST, "okr": cfg.OKR, "escenario": cfg.ESCENARIO_PCT_DEFECTO,
                   "corte": cfg.FECHA_CORTE_DEFECTO},
        "inicio": str(d["fecha"].min().date()), "dias": cfg.N_DIAS, "controles": controles,
        "equipos": lista_equipos(d, hojas["Equipos"]), "diario": tabla_diaria(d, prob),
        "fallas": lista_fallas(f), "mantenciones": lista_mantenciones(d),
    })
    sistemas = [fila for n in cfg.NIVELES for p in cfg.PERSISTENCIAS for fila in bt.cobertura_por_sistema(d, f, n, p)]
    escribir("analisis.js", "ANALISIS", {
        "backtest": bt.barrido(d), "sistemas": sistemas,
        "dias_seguidos": bt.acierto_por_dias_seguidos(d), "modelo": modelo,
        "mensual": kpi_mensual(hojas["KPI_Mensual"]), "flota": analisis_flota(d, f),
        "hallazgos": hojas["Hallazgos"].astype(str).values.tolist(),
        "supuestos": hojas["Supuestos"].iloc[:, 0].astype(str).tolist(),
    })


if __name__ == "__main__":
    main()
