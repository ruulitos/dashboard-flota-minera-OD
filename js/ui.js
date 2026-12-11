// Piezas visuales reutilizables: cada función devuelve HTML como texto.
const pildora = (estado, texto = NOMBRE_ESTADO[estado]) => `<span class="pildora ${estado}">${texto}</span>`;
const marcaInicio = f => f ? ` <span class="inicio" title="${f.s}">Inició falla hoy</span>` : "";
const enlaceEquipo = id => `<a href="#detalle?eq=${id}"><b>${id}</b></a>`;
const tarjeta = (nombre, valor, nota = "", estado = "") =>
  `<div class="kpi ${estado}"><div class="nombre">${nombre}</div><div class="valor">${valor}</div><div class="nota">${nota}</div></div>`;
const caja = (titulo, contenido, nota = "") =>
  `<section class="caja"><h2>${titulo}</h2>${nota ? `<p class="chico suave">${nota}</p>` : ""}${contenido}</section>`;
const lienzo = id => `<div id="${id}" class="grafico"></div>`;
const vacio = texto => `<p class="vacio">${texto}</p>`;
const aviso = html => `<div class="nota-caja">${html}</div>`;
const encabezado = (titulo, detalle = "") => `<div class="encabezado"><h1>${titulo}</h1><span class="suave">${detalle}</span></div>`;

// columnas: [{t: título, f: fila => celda, num: true si es numérica}]
function tabla(columnas, filas, { atributos = () => "", sinFilas = "No hay datos para esta selección." } = {}) {
  if (!filas.length) return vacio(sinFilas);
  const clase = c => c.num ? ' class="num"' : c.clase ? ` class="${c.clase}"` : "";
  const titulos = columnas.map(c => `<th${clase(c)}>${c.t}</th>`).join("");
  const cuerpo = filas.map(f => `<tr ${atributos(f)}>${columnas.map(c => `<td${clase(c)}>${c.f(f)}</td>`).join("")}</tr>`).join("");
  return `<div class="tabla"><table><thead><tr>${titulos}</tr></thead><tbody>${cuerpo}</tbody></table></div>`;
}

// Botones que guardan su valor en el estado compartido S[clave]. lista: [[valor, texto]]
const opciones = (clave, lista) => `<span class="opciones">${lista.map(([valor, texto]) =>
  `<button id="op-${clave}-${valor}" data-op="${clave}" data-valor="${valor}" aria-pressed="${String(S[clave]) === String(valor)}">${texto}</button>`).join("")}</span>`;

// Textos de las tablas de alertas (recibe la foto de un equipo, ver calculos.js)
const valorUmbral = x => `<span class="junto">${num(x.valor, x.dec)} ${x.unidad} <span class="suave">(${x.signo} ${num(x.limite, 1)})</span></span>`;
const diasTexto = n => n === 0 ? "—" : n === 1 ? "1 día" : `${n} días`;
const textoValores = x => x.sensores.map(valorUmbral).join("<br>") || "—";
function textoSensores(x, dia) {
  if (x.sensores.length) return x.sensores.map(s => s.nombre).join("<br>");
  const f = ultimaFalla(x.e, dia);                     // detenido por falla: se muestra el sistema que falló
  return f ? `<span class="suave">Falla desde ${fecha(f.f).slice(0, 5)}: ${f.s}</span>` : "—";
}
