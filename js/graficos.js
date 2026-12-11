// Gráficos reutilizables con el tema del proyecto (Plotly).
// Colores de los gráficos para cada modo. Los de estado son los mismos; en oscuro se aclaran
// lo justo para que se lean sobre fondo oscuro.
const TEMAS_GRAFICO = {
  claro: { texto: "#4A2C1A", suave: "#7A5C47", rejilla: "#F0E2CB", gris: "#C9B79C", ocre: "#B57A08", fondo: "#FFFDF9",
    azules: { 1: "#7DB8D1", 2: "#2E86AB", 3: "#17506A" }, colores: {} },
  oscuro: { texto: "#E4E9EF", suave: "#98A4B3", rejilla: "#26303B", gris: "#4A5666", ocre: "#E0A93B", fondo: "#1A212B",
    azules: { 1: "#A6D6EA", 2: "#4FA3C7", 3: "#2A7AA0" }, colores: { normal: "#4CAF50", rojo: "#E5534B", falla: "#9AA4B1", linea: "#4FA3C7" } },
};
const C = {};
let TEXTO, SUAVE, REJILLA, GRIS, OCRE, FONDO, AZULES, EJE;
function coloresGraficos(tema) {
  const t = TEMAS_GRAFICO[tema] || TEMAS_GRAFICO.claro;
  Object.assign(C, CFG.colores, t.colores);
  ({ texto: TEXTO, suave: SUAVE, rejilla: REJILLA, gris: GRIS, ocre: OCRE, fondo: FONDO, azules: AZULES } = t);
  EJE = { gridcolor: REJILLA, linecolor: GRIS, zeroline: false, automargin: true, fixedrange: true, tickfont: { color: SUAVE, size: 12 } };
}
coloresGraficos(document.documentElement.dataset.tema);

function dibujar(id, trazas, layout = {}, alto = 260) {
  const nodo = document.getElementById(id);
  if (!nodo) return;
  if (!window.Plotly) { nodo.innerHTML = vacio("Gráfico no disponible: recarga la página."); return; }
  nodo.style.height = alto + "px";
  const { xaxis, yaxis, margin, ...resto } = layout;
  Plotly.newPlot(nodo, trazas, {
    paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", separators: ",.", height: alto,
    showlegend: false, bargap: .35, dragmode: false, font: { family: "Segoe UI, system-ui, sans-serif", color: TEXTO, size: 13 },
    hoverlabel: { bgcolor: FONDO, bordercolor: GRIS, font: { color: TEXTO } }, legend: { orientation: "h", y: 1.02, yanchor: "bottom", x: 0 },
    margin: { l: 8, r: 16, t: 10, b: 8, ...margin }, xaxis: { ...EJE, ...xaxis }, yaxis: { ...EJE, ...yaxis }, ...resto,
  }, { displayModeBar: false, responsive: true });
}

// Línea horizontal de referencia con su texto
const lineaH = (y, color, texto, lado = "right") => ({
  shape: { type: "line", xref: "paper", x0: 0, x1: 1, y0: y, y1: y, line: { color, width: 1.5, dash: "dash" } },
  annotation: { xref: "paper", x: lado === "right" ? 1 : 0, y, text: texto, showarrow: false, xanchor: lado, yanchor: "bottom", font: { size: 11.5, color: SUAVE }, bgcolor: FONDO + "CC", borderpad: 0 },
});
const conLineas = (...l) => ({ shapes: l.map(x => x.shape), annotations: l.map(x => x.annotation) });

// Barras con el valor escrito. filas: [{n: nombre, v: valor, t: texto, color}]
function barrasH(id, filas, { color = C.linea, alto, extra = [], layout = {} } = {}) {
  const f = [...filas].reverse(), tope = Math.max(...filas.map(x => x.v), 0.0001);
  const holgura = 1.1 + 0.035 * Math.max(...filas.map(x => x.t.length));      // espacio para el texto al final de la barra
  dibujar(id, [{
    type: "bar", orientation: "h", x: f.map(x => x.v), y: f.map(x => x.n), text: f.map(x => x.t), textposition: "outside", cliponaxis: false,
    marker: { color: f.map(x => x.color || color), cornerradius: 4 }, customdata: f.map(x => x.t), hovertemplate: "%{y}: %{customdata}<extra></extra>",
  }, ...extra], {
    xaxis: { range: [0, tope * holgura], showticklabels: false, showgrid: false }, yaxis: { showgrid: false, ticksuffix: "  " }, ...layout,
  }, alto || 34 * filas.length + 24);
}
function barrasV(id, filas, { color = C.linea, alto = 230, layout = {} } = {}) {
  dibujar(id, [{
    type: "bar", x: filas.map(x => x.n), y: filas.map(x => x.v), text: filas.map(x => x.t), textposition: "outside", cliponaxis: false,
    marker: { color: filas.map(x => x.color || color), cornerradius: 4 }, customdata: filas.map(x => x.t), hovertemplate: "%{x}: %{customdata}<extra></extra>",
  }], {
    xaxis: { showgrid: false, type: "category" },
    yaxis: { showticklabels: false, showgrid: false, range: [0, Math.max(...filas.map(x => x.v), 0.0001) * 1.2] }, ...layout,
  }, alto);
}

// Serie diaria de un sensor, con sus umbrales y los días en que empezó una falla
function graficoSensor(id, s, e, desde, hasta) {
  const u = umbral(s, e), info = SENSORES[s], xs = [], ys = [];
  for (let d = desde; d <= hasta; d++) { xs.push(isoDe(d)); ys.push(leer(s, e, d)); }
  const vistos = [...ys.filter(v => v !== null), u.amarillo, u.rojo];
  const min = Math.min(...vistos), max = Math.max(...vistos), aire = (max - min) * .13, piso = min - aire;
  const fallas = e.fallas.filter(f => f.dia >= desde && f.dia <= hasta);
  const l = conLineas(
    lineaH(u.amarillo, OCRE, `amarillo ${info.signo} ${num(u.amarillo, 1)}`, "left"),
    lineaH(u.rojo, C.rojo, `rojo ${info.signo} ${num(u.rojo, 1)}`, "left"));
  fallas.forEach(f => l.shapes.push({ type: "line", x0: f.f, x1: f.f, yref: "paper", y0: 0, y1: 1, line: { color: C.falla, width: 1 } }));
  dibujar(id, [{
    x: xs, y: ys, mode: "lines+markers", line: { color: C.linea, width: 2 }, marker: { size: hasta - desde > 45 ? 4 : 6 },
    hovertemplate: `%{x|%d-%m-%Y}: %{y:.${info.dec}f} ${info.unidad}<extra></extra>`,
  }, {
    x: fallas.map(f => f.f), y: fallas.map(() => piso), mode: "markers", marker: { symbol: "x", size: 10, color: C.falla },
    text: fallas.map(f => f.s), hovertemplate: "%{x|%d-%m-%Y}: inicia falla · %{text}<extra></extra>",
  }], {
    ...l, xaxis: { type: "date", tickformat: "%d-%m", nticks: 6, showgrid: false, range: [isoDe(desde - 1), isoDe(hasta + 1)] },
    yaxis: { range: [piso - aire * .6, max + aire * 1.5], nticks: 6 },
  }, 230);
}
