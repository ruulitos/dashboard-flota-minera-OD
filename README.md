# Monitoreo de Flota Minera

Prototipo académico del Grupo 8, Organización Digital, Universidad Católica del Norte, sede Coquimbo. Muestra el estado diario de 38 equipos mineros, prioriza las alertas de sensores, comprueba con la historia si esas alertas funcionan y calcula los OKR del proyecto.

**Los datos son sintéticos** (semilla 42). No corresponden a una faena real.

## Cómo abrirlo

Doble clic en `index.html`. No necesita servidor, instalación ni internet: los datos y la librería de gráficos están dentro de la carpeta.

Cada vista tiene su propio enlace. Por ejemplo, `index.html#detalle?f=2025-02-07&eq=PL-01` abre la pala PL-01 con fecha de corte 07-02-2025.

## Guía de uso

El botón **📘 Guía de uso** de la barra lateral abre `guia/index.html`: cómo se hizo, cómo se usa cada página con capturas numeradas, el guion de la demostración y las preguntas difíciles. La misma guía está en PDF en `guia/Guia_dashboard_flota.pdf`.

Si cambia el aspecto del dashboard, las capturas y el PDF se regeneran con:

```powershell
pip install playwright pillow
```

```powershell
python herramientas/generar_guia.py
```

## Modo claro y oscuro

El selector **Modo de color** de la barra lateral cambia todo el tablero, gráficos incluidos. El navegador recuerda la elección. Al imprimir se usa siempre el modo claro.

## Cómo publicarlo en GitHub Pages

1. Sube esta carpeta a un repositorio **público** (con la cuenta gratuita, Pages solo funciona en repositorios públicos).
2. En el repositorio: **Settings → Pages → Source: Deploy from a branch → Branch: `main`, carpeta `/ (root)` → Save**.
3. Espera uno o dos minutos. La dirección queda como `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.

Cada `git push` a `main` actualiza el sitio.

## Cómo está armado

Python hace los cálculos una sola vez y los guarda como archivos. El navegador solo filtra, suma y dibuja. Por eso no hace falta Streamlit ni un servidor.

```
data/*.xlsx, *.csv  →  generar_datos.py (usa src/)  →  datos/*.js  →  index.html + js/
```

| Carpeta o archivo | Qué contiene |
|---|---|
| `index.html`, `css/` | Estructura, panel lateral e identidad visual |
| `js/paginas/` | Las 10 páginas, un archivo cada una |
| `js/calculos.js` | Indicadores y alertas según fecha y filtro |
| `js/graficos.js`, `js/ui.js`, `js/formato.js` | Gráficos, componentes y formato chileno de números |
| `js/excel.js` | Genera el Excel del resumen semanal |
| `src/config.py` | Umbrales, metas de los OKR y textos de las acciones |
| `src/data.py` | Carga y valida la base |
| `src/rules.py` | Semáforo, días seguidos en alerta y acciones sugeridas |
| `src/kpis.py`, `src/backtest.py`, `src/model.py` | Indicadores, desempeño de las alertas y modelo de probabilidad |
| `datos/` | Resultado de los cálculos. **No se edita a mano** |
| `tests/` | Pruebas de aceptación |
| `docs/` | Guion de la demostración y preguntas difíciles |
| `guia/` | Guía de uso ilustrada (HTML, capturas y PDF) |
| `herramientas/generar_guia.py` | Regenera las capturas y el PDF de la guía |

La estructura que pedía el enunciado se mantiene, traducida a HTML: `app.py` es `index.html` + `js/app.js`, `pages/` es `js/paginas/`, `charts.py` es `js/graficos.js` y `ui.py` es `js/ui.js`.

## Cómo recalcular los datos

Solo hace falta si cambias la base, un umbral o una meta. Requiere Python 3.12.

```powershell
pip install -r requirements.txt
```

```powershell
python generar_datos.py
```

```powershell
python -m pytest -v
```

Las 30 pruebas comparan los resultados con las cifras del informe (tolerancia de ±0,1 puntos o ±1 unidad).

## Qué hay que saber al leer las cifras

- **“En falla”** es un día con más de 12 horas detenido. Una falla más corta deja el color de los sensores y agrega la marca **Inició falla hoy**.
- **La línea base de 10,1 %** es la probabilidad de falla en 3 días para un día cualquiera. Si ese día no hay alerta, baja a 6,8 %.
- **El “2,3 veces más fallas” de los equipos antiguos** (hoja Hallazgos) compara dos definiciones de edad distintas. Con una sola definición, son 11,1 fallas por equipo-año hasta los 3 años y 15,1 desde los 7: 1,4 veces.
- **El ahorro es un escenario.** Depende de que una alerta termine en una intervención, y eso no se puede medir con esta base.
- **El tiempo de detección con monitoreo (0,23 h)** es un supuesto de la base, no una medición.
- **La ventaja del modelo de probabilidad está inflada**: los datos sintéticos siguen patrones más regulares que una faena.

## Créditos

Sebastián Bugueño Rodríguez, Natalia Fredes Rivera, Mariaignacia Malebrán Cortés, Carlos Peña Jara y Diego Rojas Carvajal. Docente: Miguel Rojas Castillo.

Gráficos con [Plotly.js](https://plotly.com/javascript/) (licencia MIT).
