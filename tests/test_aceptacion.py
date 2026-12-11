"""Pruebas de aceptación: si todas pasan, el tablero entrega las cifras de los informes.

Uso:  python -m pytest -v        Tolerancia: ±0,1 puntos porcentuales o ±1 unidad.
"""
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from src import backtest as bt
from src import data, kpis, rules

PP, UNIDAD = 0.1, 1
D = data.cargar_diario()
F = data.cargar_hojas()["Fallas"]
HOY = D[D["fecha"] == "2025-02-07"].set_index("id_equipo")


def aprox(valor, tolerancia):
    return pytest.approx(valor, abs=tolerancia)


# ------------------------------------------------------------ base completa
def test_validaciones_de_carga():
    assert all(c["ok"] for c in data.validar(D, F))


def test_tamano_de_la_base():
    assert (D["id_equipo"].nunique(), len(D), len(F)) == (38, 41648, 1425)
    assert F["costo_total_usd"].sum() / 1e6 == aprox(129.1, 0.1)


def test_dias_con_motor_detenido_quedan_sin_lectura():
    assert D["motor_detenido"].sum() == 557
    assert D.loc[D["motor_detenido"], data.SENSORES].isna().all().all()


@pytest.mark.parametrize("anio,n,costo", [(2023, 431, 35.0), (2024, 484, 46.8), (2025, 510, 47.3)])
def test_fallas_y_costo_por_anio(anio, n, costo):
    f = F[F["fecha_inicio"].dt.year == anio]
    assert len(f) == n and f["costo_total_usd"].sum() / 1e6 == aprox(costo, 0.1)


@pytest.mark.parametrize("anio,disp,horas", [(2023, 94.9, 8687), (2024, 94.4, 10747), (2025, 94.4, 11627)])
def test_disponibilidad_y_horas_no_programadas(anio, disp, horas):
    d = D[D["anio"] == anio]
    assert kpis.disponibilidad(d) == aprox(disp, PP)
    assert d["horas_fuera_servicio_no_prog"].sum() == aprox(horas, UNIDAD)


def test_horas_no_programadas_totales():
    assert D["horas_fuera_servicio_no_prog"].sum() == aprox(31061, UNIDAD)


def test_fallas_con_senal_previa():
    con = F[F["tuvo_alerta_previa"] == 1]
    assert len(con) == 706 and 100 * len(con) / len(F) == aprox(49.5, PP)
    assert con["costo_total_usd"].sum() / 1e6 == aprox(72.1, 0.1)
    assert 100 * con["costo_total_usd"].sum() / F["costo_total_usd"].sum() == aprox(55.8, PP)


def test_tiempo_de_deteccion():
    por_turno = F.groupby("turno")["tiempo_deteccion_reactivo_h"].mean()
    assert F["tiempo_deteccion_reactivo_h"].mean() == aprox(3.03, 0.01)
    assert por_turno["Día"] == aprox(2.33, 0.01) and por_turno["Noche"] == aprox(3.70, 0.01)
    assert F["tiempo_deteccion_monitoreo_est_h"].mean() == aprox(0.23, 0.01)


def test_semanas_equipo_por_color():
    s = kpis.semanas_por_color(D)
    assert (s["verde"], s["amarillo"], s["rojo"]) == (aprox(74.6, PP), aprox(13.6, PP), aprox(11.8, PP))


def test_backtest_precision_y_cobertura():
    r = bt.evaluar(D, bt.alerta_segun_regla(D))
    assert bt.precision(r) == aprox(62.2, PP) and bt.cobertura(r) == aprox(53.5, PP)


def test_backtest_con_dos_dias_seguidos():
    assert bt.precision(bt.evaluar(D, bt.alerta_segun_regla(D, persistencia=2))) == aprox(66.9, PP)


def test_linea_base_del_informe_es_el_azar():
    """El 10,1 % del informe es la tasa de un día CUALQUIERA; sin alerta el valor es 6,8 %."""
    base = bt.linea_base(bt.evaluar(D, bt.alerta_segun_regla(D)))
    assert base["azar"] == aprox(10.1, PP) and base["sin_alerta"] == aprox(6.8, PP)


def test_fallas_por_equipo_anio_segun_edad():
    tasas = [fila["fallas_equipo_anio"] for fila in kpis.por_tramo_edad(D)]
    assert tasas == [aprox(11.1, PP), aprox(12.7, PP), aprox(15.1, PP)]


# ------------------------------------------------------------ corte 07-02-2025
def test_estados_del_corte():
    assert HOY["estado_final"].value_counts().to_dict() == {0: 29, 1: 6, 2: 2, 3: 1}
    assert HOY.index[HOY["estado_final"] == 3].tolist() == ["PF-05"]


def test_kpi_del_corte():
    assert kpis.disponibilidad(HOY) == aprox(91.7, PP)
    assert HOY["horas_efectivas"].sum() == aprox(639, UNIDAD) and kpis.uebd(HOY) == aprox(70.1, PP)
    assert HOY["temp_motor_max_c"].idxmax() == "CX-12" and HOY["temp_motor_max_c"].max() == aprox(98.9, PP)
    assert HOY["nivel_combustible_pct"].mean() == aprox(82.9, PP)


@pytest.mark.parametrize("equipo,estado,columna,valor,dias", [
    ("PF-01", 2, "vibracion_mm_s", 6.14, 2), ("PF-03", 2, "vibracion_mm_s", 5.96, 1),
    ("PL-01", 1, "vibracion_mm_s", 5.54, 5), ("PL-05", 1, "vibracion_mm_s", 5.56, 3),
    ("BD-03", 1, "presion_aceite_bar", 3.69, 2), ("CX-12", 1, "temp_motor_max_c", 98.89, 2),
    ("AP-04", 1, "vibracion_mm_s", 5.25, 1), ("CX-01", 1, "vibracion_mm_s", 4.45, 1)])
def test_equipos_en_alerta(equipo, estado, columna, valor, dias):
    fila = HOY.loc[equipo]
    assert (fila["estado_final"], fila["dias_en_alerta"]) == (estado, dias)
    assert fila[columna] == aprox(valor, 0.005)


def test_disponibilidad_7_dias():
    assert kpis.disponibilidad_7d(D, "PF-01", "2025-02-07") == aprox(82.7, PP)


def test_accion_sugerida():
    assert rules.accion_sugerida(HOY.loc["PF-05"]) == "Orden de reparación en curso"
    assert rules.accion_sugerida(HOY.loc["PL-01"]).startswith("PRIORITARIO: Inspeccionar")
    assert rules.accion_sugerida(HOY.loc["CX-01"]).startswith("Inspeccionar")


# ------------------------------------------------------------ hechos del guion
def test_hechos_del_guion():
    f = F[F["fecha_inicio"].between("2025-02-08", "2025-02-11")]
    en_alerta = HOY.index[HOY["estado_final"].isin([1, 2])]
    assert {"PL-01", "PL-05", "AP-04", "BD-03", "CX-12"} <= set(f["id_equipo"]) & set(en_alerta)
    pl01 = f[(f["id_equipo"] == "PL-01") & (f["fecha_inicio"] == pd.Timestamp("2025-02-08"))].iloc[0]
    assert pl01["sistema_afectado"] == "Frenos / suspensión" and pl01["costo_total_usd"] == 70683
