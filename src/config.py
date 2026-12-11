"""Configuración única del proyecto: rutas, umbrales, colores y metas de los KR.

Si el equipo quiere cambiar un umbral o una meta, se cambia SOLO aquí y se
vuelve a ejecutar `python generar_datos.py`. El HTML lee estos mismos valores.
"""
from pathlib import Path

# --- Rutas (relativas a la carpeta del proyecto) ---
RAIZ = Path(__file__).resolve().parent.parent
CSV_DIARIO = RAIZ / "data" / "Diario_Flota_2023_2025.csv"
EXCEL = RAIZ / "data" / "Base_Datos_Flota_Minera_2023_2025.xlsx"
CARPETA_SALIDA = RAIZ / "datos"

# --- Dimensiones esperadas de la base ---
N_EQUIPOS = 38
N_DIAS = 1096
N_FALLAS = 1425
FECHA_CORTE_DEFECTO = "2025-02-07"

# --- Tipos de equipo, en el orden en que se muestran ---
TIPOS = ["CAEX", "Pala", "Perforadora", "Bulldozer", "Equipo de apoyo"]

# --- Umbrales de sensores: (amarillo, rojo). Inferidos de la base, no del fabricante ---
UMBRALES = {
    "vibracion": {"amarillo": 4.4, "rojo": 5.6},          # mm/s, alerta si es >=
    "presion": {"amarillo": 4.0, "rojo": 3.5},            # bar, alerta si es <
    "temperatura": {                                      # °C, alerta si es >=
        "CAEX": {"amarillo": 97.5, "rojo": 104.0},
        "Pala": {"amarillo": 96.5, "rojo": 103.0},
        "Bulldozer": {"amarillo": 95.5, "rojo": 102.5},
        "Perforadora": {"amarillo": 93.5, "rojo": 100.0},
        "Equipo de apoyo": {"amarillo": 91.5, "rojo": 99.8},
    },
    "disponibilidad": {"verde": 94.0, "rojo": 88.0},      # %, 7 días
}

# --- Identidad visual (mockups del Hito 2) ---
COLORES = {
    "normal": "#3C8D40",
    "amarillo": "#F2B134",
    "rojo": "#C0392B",
    "falla": "#3A3A3A",
    "linea": "#2E86AB",
}

# --- Acción sugerida según el sensor fuera de rango ---
ACCIONES = {
    "vibracion": "Inspeccionar rodamientos / tren de rodaje en la próxima ventana",
    "presion": "Revisar nivel y circuito de lubricación",
    "temperatura": "Revisar sistema de refrigeración",
    "falla": "Orden de reparación en curso",
}

# --- Definición del backtest elegida por el equipo ---
BACKTEST = {"ventana": 3, "persistencia": 1, "nivel": 1,
            "meta_precision": 60.0, "meta_cobertura": 45.0}
VENTANAS = range(1, 8)        # días de anticipación
PERSISTENCIAS = (1, 2, 3)     # días seguidos en alerta
NIVELES = (1, 2)              # 1 = amarillo o rojo, 2 = solo rojo

# --- Escenario de ahorro ---
ESCENARIO_PCT_DEFECTO = 20

# --- OKR / Balanced Scorecard ---
# sentido: "max" = el valor debe ser <= meta; "min" = el valor debe ser >= meta
OKR = [
    {"kr": "KR1.1", "perspectiva": "Financiera",
     "objetivo": "O1. Proteger el margen reduciendo el costo de las fallas que hoy se pagan de urgencia",
     "nombre": "Costo anual de fallas", "base": "USD 47,3 M (2025)", "meta_txt": "≤ USD 42,6 M (−10 %)",
     "meta": 42.6, "sentido": "max", "tipo": "Escenario"},
    {"kr": "KR1.2", "perspectiva": "Financiera",
     "objetivo": "O1. Proteger el margen reduciendo el costo de las fallas que hoy se pagan de urgencia",
     "nombre": "Sobrecosto por urgencia", "base": "USD 2,7 M/año (prom. 2023–25)", "meta_txt": "≤ USD 2,4 M (−10 %)",
     "meta": 2.4, "sentido": "max", "tipo": "Escenario"},
    {"kr": "KR2.1", "perspectiva": "Clientes internos",
     "objetivo": "O2. Entregar a Operaciones una flota más disponible y predecible",
     "nombre": "Disponibilidad mecánica", "base": "94,4 % (2025)", "meta_txt": "≥ 94,9 % (nivel 2023)",
     "meta": 94.9, "sentido": "min", "tipo": "Escenario"},
    {"kr": "KR2.2", "perspectiva": "Clientes internos",
     "objetivo": "O2. Entregar a Operaciones una flota más disponible y predecible",
     "nombre": "Horas fuera de servicio no programado", "base": "11.627 h (2025)", "meta_txt": "≤ 9.900 h (−15 %)",
     "meta": 9900, "sentido": "max", "tipo": "Escenario"},
    {"kr": "KR3.1", "perspectiva": "Procesos internos",
     "objetivo": "O3. Pasar de reaccionar a anticipar",
     "nombre": "Cobertura: fallas alertadas ≥ 1 día antes", "base": "0 % (sin sistema)", "meta_txt": "≥ 45 %",
     "meta": 45.0, "sentido": "min", "tipo": "Medido (backtest)"},
    {"kr": "KR3.2", "perspectiva": "Procesos internos",
     "objetivo": "O3. Pasar de reaccionar a anticipar",
     "nombre": "Precisión: alertas seguidas de falla en ≤ 3 días", "base": "10 % (azar)", "meta_txt": "≥ 60 %",
     "meta": 60.0, "sentido": "min", "tipo": "Medido (backtest)"},
    {"kr": "KR3.3", "perspectiva": "Procesos internos",
     "objetivo": "O3. Pasar de reaccionar a anticipar",
     "nombre": "Tiempo medio de detección", "base": "3,0 h", "meta_txt": "≤ 0,5 h",
     "meta": 0.5, "sentido": "max", "tipo": "Supuesto"},
    {"kr": "KR4.1", "perspectiva": "Aprendizaje y crecimiento",
     "objetivo": "O4. Que el dato sea parte de la rutina del supervisor y del planificador",
     "nombre": "Tiempo para conocer el estado de la flota al iniciar turno",
     "base": "planilla de 38 filas × 45 columnas", "meta_txt": "< 30 s",
     "meta": 30, "sentido": "max", "tipo": "Prueba de usabilidad"},
    {"kr": "KR4.2", "perspectiva": "Aprendizaje y crecimiento",
     "objetivo": "O4. Que el dato sea parte de la rutina del supervisor y del planificador",
     "nombre": "Equipos con semáforo diario y 5 indicadores", "base": "0 de 38", "meta_txt": "38 de 38",
     "meta": 38, "sentido": "min", "tipo": "Medido (prototipo)"},
]
