// Navegación, barra lateral y reproducción día a día.
const $ = id => document.getElementById(id);
const ORDEN = ["resumen", "alertas", "detalle", "costos", "backtest", "okr", "analisis", "modelo", "exportar", "acerca"];
const contenedor = $("pagina");
let reloj = null, esperaEnlace = null;

// ---------------------------------------------------------------- dibujar
function dibujarPagina() {
  const foco = document.activeElement && document.activeElement.id;
  contenedor.querySelectorAll(".js-plotly-plot").forEach(n => Plotly.purge(n));
  const p = PAGINAS[S.pagina];
  contenedor.innerHTML = p.html();
  if (p.graficos) p.graficos();
  document.title = `${p.titulo} · Monitoreo de Flota Minera`;
  if (foco && $(foco) && document.activeElement.id !== foco) $(foco).focus({ preventScroll: true });
}
function dibujarMenu() {
  $("menu").innerHTML = ORDEN.map(k => {
    const activa = k === S.pagina;
    return `<a href="#${k}" ${activa ? 'class="activa" aria-current="page"' : ""}>${PAGINAS[k].menu}</a>`;
  }).join("");
}
function sincronizarFiltros() {
  $("f-tipo").value = S.tipo;
  $("f-dia").value = S.dia;
  $("f-fecha").value = isoDe(S.dia);
  $("b-antes").disabled = S.dia === 0;
  $("b-despues").disabled = S.dia === N_DIAS - 1;
  document.querySelectorAll("[name=alerta]").forEach(r => { r.checked = (r.value === "1") === S.soloAlerta; });
}
// Si el equipo elegido no es del tipo filtrado, pasa al más crítico de ese tipo
function revisarEquipo() {
  const grupo = equiposDe(S.tipo);
  if (!grupo.some(e => e.id === S.eq)) S.eq = (alertasActivas(grupo, S.dia)[0] || { e: grupo[0] }).e.id;
}
// El enlace guarda lo que se está viendo: se puede copiar y compartir.
// Se escribe con una pequeña espera para no saturar al navegador al arrastrar la fecha.
function guardarEnlace() {
  const consulta = new URLSearchParams({ f: isoDe(S.dia) });
  if (S.tipo !== "Todos") consulta.set("t", S.tipo);
  if (S.pagina === "detalle") consulta.set("eq", S.eq);
  history.replaceState(null, "", `#${S.pagina}?${consulta}`);
}
function actualizar() {
  revisarEquipo();
  sincronizarFiltros();
  dibujarMenu();
  clearTimeout(esperaEnlace);
  esperaEnlace = setTimeout(guardarEnlace, 200);
  dibujarPagina();
}

// ---------------------------------------------------------------- navegación y fecha
const limitar = d => Number.isFinite(d) ? Math.min(N_DIAS - 1, Math.max(0, d)) : diaDe(CFG.corte);
function irAlDia(d) { S.dia = limitar(d); actualizar(); }

function leerEnlace() {
  const [pag, consulta] = location.hash.slice(1).split("?"), q = new URLSearchParams(consulta || "");
  const antes = S.pagina;
  S.pagina = PAGINAS[pag] ? pag : "resumen";
  if (q.get("f")) S.dia = limitar(diaDe(q.get("f")));
  if (CFG.tipos.includes(q.get("t"))) S.tipo = q.get("t");
  if (POR_ID[q.get("eq")]) S.eq = q.get("eq");
  actualizar();
  if (antes !== S.pagina) window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- reproducción (1 día por segundo)
function detener() {
  clearInterval(reloj);
  reloj = null;
  $("b-play").textContent = "▶ Reproducir";
}
function reproducir() {
  if (reloj) return detener();
  let quedan = Math.max(1, Number($("f-dias").value) || 7);
  $("b-play").textContent = "⏸ Pausar";
  reloj = setInterval(() => {
    irAlDia(S.dia + 1);
    quedan -= 1;
    if (quedan <= 0 || S.dia === N_DIAS - 1) detener();
  }, 1000);
}

// ---------------------------------------------------------------- modo claro u oscuro
function marcarTema(tema) {
  document.querySelectorAll(".tema button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tema === tema)));
}
function cambiarTema(tema) {
  document.documentElement.dataset.tema = tema;
  try { localStorage.setItem("tema", tema); } catch (e) { /* sin almacenamiento: dura hasta recargar */ }
  marcarTema(tema);
  coloresGraficos(tema);
  dibujarPagina();
}
// Al imprimir o guardar PDF se usa siempre el modo claro (papel blanco)
function prepararImpresion() {
  const tema = () => document.documentElement.dataset.tema;
  window.addEventListener("beforeprint", () => { if (tema() === "oscuro") { coloresGraficos("claro"); dibujarPagina(); } });
  window.addEventListener("afterprint", () => { if (tema() === "oscuro") { coloresGraficos("oscuro"); dibujarPagina(); } });
}

// ---------------------------------------------------------------- inicio
function revisarDatos() {
  const malos = FLOTA.controles.filter(c => !c.ok).map(c => c.control);
  if (D.estado.length !== EQUIPOS.length * N_DIAS) malos.push("El archivo datos/flota.js está incompleto");
  if (!malos.length) return;
  $("aviso").hidden = false;
  $("aviso").innerHTML = "<b>La base no pasó la validación:</b> " + malos.join(" · ");
}
function alHacerClic(ev) {
  const opcion = ev.target.closest("[data-op]"), fila = ev.target.closest("tr[data-eq]");
  if (opcion) {
    const v = opcion.dataset.valor;
    S[opcion.dataset.op] = isNaN(v) ? v : Number(v);
    dibujarPagina();
  } else if (fila && !ev.target.closest("a")) {
    location.hash = `#detalle?eq=${fila.dataset.eq}`;
  }
}
function iniciar() {
  $("f-tipo").innerHTML = ["Todos", ...CFG.tipos].map(t => `<option value="${t}">${t} (${equiposDe(t).length})</option>`).join("");
  $("f-dia").max = N_DIAS - 1;
  $("f-fecha").min = isoDe(0);
  $("f-fecha").max = isoDe(N_DIAS - 1);
  $("f-tipo").onchange = ev => { S.tipo = ev.target.value; actualizar(); };
  $("f-dia").oninput = ev => irAlDia(Number(ev.target.value));
  $("f-fecha").onchange = ev => { if (ev.target.value) irAlDia(diaDe(ev.target.value)); };
  $("b-antes").onclick = () => { detener(); irAlDia(S.dia - 1); };
  $("b-despues").onclick = () => { detener(); irAlDia(S.dia + 1); };
  $("b-play").onclick = reproducir;
  document.querySelectorAll("[name=alerta]").forEach(r => { r.onchange = () => { S.soloAlerta = r.value === "1"; actualizar(); }; });
  document.querySelectorAll(".tema button").forEach(b => { b.onclick = () => cambiarTema(b.dataset.tema); });
  marcarTema(document.documentElement.dataset.tema);
  prepararImpresion();
  contenedor.addEventListener("click", alHacerClic);
  window.addEventListener("hashchange", leerEnlace);
  revisarDatos();
  leerEnlace();
}
iniciar();
