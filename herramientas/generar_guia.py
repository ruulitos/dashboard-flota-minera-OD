"""Genera las capturas numeradas de la guía y su versión en PDF.

Abre el dashboard en Microsoft Edge (sin ventana), toma una captura de cada vista,
dibuja recuadros numerados sobre las partes que explica la guía y guarda:
  guia/img/*.jpg                     capturas con sus números
  guia/Guia_dashboard_flota.pdf      la guía lista para imprimir o enviar

Solo hace falta volver a ejecutarlo si cambia el aspecto del dashboard.
Requiere:  pip install playwright pillow   (usa el Edge que ya trae Windows)
Uso:       python herramientas/generar_guia.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
TABLERO = (RAIZ / "index.html").as_uri()
GUIA = RAIZ / "guia" / "index.html"
CARPETA_IMG = RAIZ / "guia" / "img"
PDF = RAIZ / "guia" / "Guia_dashboard_flota.pdf"

ANCHO, ALTO, ESCALA = 1366, 768, 1.25          # ventana de un notebook típico
NARANJO = (232, 89, 12)                         # color de los recuadros: se ve en modo claro y oscuro
FUENTE = "C:/Windows/Fonts/segoeuib.ttf"

# Cada captura: nombre, vista, modo, elemento al que bajar (o None), recorte y marcas.
# Una marca es una lista de elementos; el recuadro los rodea a todos.
#   "caja:Título"  la tarjeta cuyo título empieza así     "th:Texto"   encabezado de columna
#   "p:Texto"      párrafo que empieza así               "grupo:sel"  bloque de la barra lateral
#   "padre:sel"    el contenedor del elemento             otro texto   selector CSS
LATERAL = {"x": 0, "y": 0, "width": 262, "height": ALTO}
CAPTURAS = [
    ("lateral", "#resumen?f=2025-02-07", "claro", None, LATERAL, [
        [".tema"], ["#b-guia"], ["#f-tipo"], ["#f-fecha", "#f-dia"], ["#b-antes", "#b-despues"],
        ["#b-play", "#f-dias"], ["grupo:[name=alerta]"], [".leyenda"]]),
    ("resumen", "#resumen?f=2025-02-07", "claro", None, None, [
        ["#menu"], [".rejilla.kpis"], ["caja:Equipos que requieren"], ["caja:Estado de los equipos"]]),
    ("alertas", "#alertas?f=2025-02-07", "claro", None, None, [
        ["#pagina .opciones"], ['tr[data-eq="PL-01"]'], ["th:Días seguidos"], ["th:Acción sugerida"],
        ["caja:¿Cuánto confiar"], ["caja:Lo que no ve"]]),
    ("detalle_0702", "#detalle?f=2025-02-07&eq=PL-01", "claro", None, None, [
        ["#f-equipo"], ["#pagina .opciones"], ["padre:#pagina h1"], ["p:Acción sugerida"], [".rejilla.kpis"],
        ["caja:Vibración"]]),
    ("detalle_0802", "#detalle?f=2025-02-08&eq=PL-01", "claro", None, None, [
        ["#b-despues"], ["padre:#pagina h1"], [".nota-caja"], ["caja:Vibración"]]),
    ("detalle_abajo", "#detalle?f=2025-02-08&eq=PL-01", "claro", "caja:Historial de fallas", None, [
        ["caja:Historial de fallas"], ["caja:Mantenciones programadas"], ["caja:Comparación con sus pares"]]),
    ("costos", "#costos?f=2025-02-07", "claro", None, None, [
        ["#pagina .controles"], [".rejilla.kpis"], ["caja:Costo de fallas por año"], ["caja:En qué se va"]]),
    ("costos_simulador", "#costos?f=2025-02-07", "claro", "caja:Simulador de ahorro", None, [
        ["#f-escenario"], ["#t-ahorro"], ["caja:Mantención programada"], ["caja:Horas hasta detectar"]]),
    ("backtest", "#backtest?f=2025-02-07", "claro", None, None, [
        ["#pagina .controles"], [".rejilla.kpis"], ["caja:Compromiso entre"], ["caja:Qué pasó con"]]),
    ("backtest_abajo", "#backtest?f=2025-02-07", "claro", "caja:Línea base", None, [
        ["caja:Línea base"], ["caja:Lectura adicional"]]),
    ("okr", "#okr?f=2025-02-07", "claro", None, None, [
        ["#pagina .controles"], ["caja:Financiera"], ["th:Avance"]]),
    ("analisis", "#analisis?f=2025-02-07", "claro", None, None, [
        ["caja:Uso del tiempo"], ["caja:Envejecimiento"], ["caja:Estacionalidad"], ["caja:Comparación de CAEX"]]),
    ("modelo", "#modelo?f=2025-02-07", "claro", None, None, [
        [".nota-caja"], ["caja:Equipos con mayor"], ["caja:Precisión y cobertura"]]),
    ("exportar", "#exportar?f=2025-02-07", "claro", None, None, [
        ["#b-excel", "#b-pdf"], ["caja:Indicadores"], ["caja:Alertas activas"]]),
    ("acerca", "#acerca?f=2025-02-07", "claro", "caja:Qué problema", None, [
        ["caja:Qué problema"], ["caja:Limitaciones"], ["caja:Cómo se calculan"], ["caja:Reglas del semáforo"]]),
    ("oscuro_resumen", "#resumen?f=2025-02-07", "oscuro", None, None, [[".tema"]]),
    ("oscuro_detalle", "#detalle?f=2025-02-08&eq=PL-01", "oscuro", None, None, []),
]

# Busca los elementos y devuelve el rectángulo que los rodea, en píxeles de la ventana
JS_RECTANGULO = """sels => {
  const buscar = s => {
    const [tipo, ...resto] = s.split(":"), texto = resto.join(":");
    const empieza = (lista, t) => [...document.querySelectorAll(lista)].find(x => x.textContent.trim().startsWith(t));
    if (tipo === "caja") { const h = empieza("#pagina h2", texto); return h && h.closest(".caja"); }
    if (tipo === "th") return empieza("#pagina th", texto);
    if (tipo === "p") return empieza("#pagina p", texto);
    if (tipo === "grupo") { const e = document.querySelector(texto); return e && e.closest(".grupo"); }
    if (tipo === "padre") { const e = document.querySelector(texto); return e && e.parentElement; }
    return document.querySelector(s);
  };
  const r = sels.map(buscar).filter(Boolean).map(e => e.getBoundingClientRect());
  if (!r.length) return null;
  return [Math.min(...r.map(q => q.left)), Math.min(...r.map(q => q.top)), Math.max(...r.map(q => q.right)), Math.max(...r.map(q => q.bottom))];
}"""


def bajar_a(pagina, selector):
    """Deja el elemento arriba de la pantalla, bajo el menú fijo."""
    pagina.evaluate("""s => { const h = [...document.querySelectorAll('#pagina h2')].find(x => x.textContent.trim().startsWith(s));
        h.closest('.caja').scrollIntoView({ block: 'start' }); window.scrollBy(0, -62); }""", selector.split(":", 1)[1])
    pagina.wait_for_timeout(300)


def dibujar_marcas(ruta_png, rectangulos, recorte):
    """Dibuja un recuadro naranjo y un círculo con su número por cada marca."""
    img = Image.open(ruta_png).convert("RGB")
    lapiz = ImageDraw.Draw(img)
    fuente = ImageFont.truetype(FUENTE, int(17 * ESCALA))
    dx, dy = (recorte["x"], recorte["y"]) if recorte else (0, 0)
    radio, aire = int(14 * ESCALA), 4
    for numero, r in enumerate(rectangulos, start=1):
        if r is None:
            continue
        x0, y0, x1, y1 = [(v - d) * ESCALA for v, d in zip(r, (dx, dy, dx, dy))]
        x0, y0 = max(x0 - aire, 2), max(y0 - aire, 2)
        x1, y1 = min(x1 + aire, img.width - 3), min(y1 + aire, img.height - 3)
        lapiz.rounded_rectangle([x0, y0, x1, y1], radius=8, outline=NARANJO, width=int(3 * ESCALA))
        # El círculo va a la izquierda del recuadro si hay espacio; si no, sobre su esquina
        if x0 - 2 * radio - 6 > 0:
            cx, cy = x0 - radio - 3, (y0 + y1) / 2 if y1 - y0 < 4 * radio else y0 + radio + 6
        else:
            cx, cy = x0 + 2, y0 + 2
        cx = min(max(cx, radio + 2), img.width - radio - 2)
        cy = min(max(cy, radio + 2), img.height - radio - 2)
        lapiz.ellipse([cx - radio, cy - radio, cx + radio, cy + radio], fill=NARANJO, outline=(255, 255, 255), width=3)
        lapiz.text((cx, cy), str(numero), fill=(255, 255, 255), font=fuente, anchor="mm")
    img.save(ruta_png.with_suffix(".jpg"), quality=84, optimize=True)
    ruta_png.unlink()


def capturar(navegador):
    CARPETA_IMG.mkdir(parents=True, exist_ok=True)
    pagina = navegador.new_page(viewport={"width": ANCHO, "height": ALTO}, device_scale_factor=ESCALA)
    errores = []
    pagina.on("pageerror", lambda e: errores.append(str(e)))
    pagina.goto(TABLERO + "#resumen?f=2025-02-07")
    pagina.wait_for_timeout(1500)
    for nombre, vista, modo, bajar, recorte, marcas in CAPTURAS:
        if pagina.evaluate("document.documentElement.dataset.tema") != modo:
            pagina.click("#b-" + modo)
        pagina.evaluate("v => { location.hash = v; window.scrollTo(0, 0); }", vista)
        pagina.mouse.move(ANCHO - 5, ALTO - 5)                       # que el cursor no deje marcas de hover
        pagina.wait_for_timeout(1000)
        if bajar:
            bajar_a(pagina, bajar)
        rectangulos = [pagina.evaluate(JS_RECTANGULO, m) for m in marcas]
        faltan = [i + 1 for i, r in enumerate(rectangulos) if r is None]
        if faltan:
            print(f"  aviso: en '{nombre}' no se encontraron las marcas {faltan}")
        ruta = CARPETA_IMG / f"{nombre}.png"
        pagina.screenshot(path=str(ruta), clip=recorte)
        dibujar_marcas(ruta, rectangulos, recorte)
        print("  captura:", nombre)
    pagina.click("#b-claro")                                          # deja el modo claro guardado
    pagina.close()
    if errores:
        raise SystemExit("El dashboard mostró errores: " + "; ".join(errores))


def imprimir_pdf(navegador):
    pagina = navegador.new_page()
    pagina.goto(GUIA.as_uri())
    pagina.wait_for_timeout(800)
    pagina.pdf(path=str(PDF), format="A4", print_background=True,
               margin={"top": "14mm", "bottom": "14mm", "left": "13mm", "right": "13mm"},
               display_header_footer=True, header_template="<span></span>",
               footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#7A5C47">'
                               'Guía del dashboard · Grupo 8 · página <span class="pageNumber"></span> de <span class="totalPages"></span></div>')
    pagina.close()
    print("  PDF:", PDF.relative_to(RAIZ))


if __name__ == "__main__":
    with sync_playwright() as p:
        edge = p.chromium.launch(channel="msedge")
        capturar(edge)
        imprimir_pdf(edge)
        edge.close()
