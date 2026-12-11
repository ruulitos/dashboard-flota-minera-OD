// Cálculos que dependen de la fecha de corte y del filtro de tipo.
// El estado final, los días en alerta, el backtest y el modelo vienen calculados desde Python.
const CFG = FLOTA.config, EQUIPOS = FLOTA.equipos, N_DIAS = FLOTA.dias, D = FLOTA.diario;
const ESTADOS = ["normal", "amarillo", "rojo", "falla"];
const NOMBRE_ESTADO = { normal: "Normal", amarillo: "Amarillo", rojo: "Rojo", falla: "En falla" };
const SENSORES = {
  vibracion: { nombre: "Vibración", unidad: "mm/s", dec: 2, signo: "≥" },
  presion: { nombre: "Presión de aceite", unidad: "bar", dec: 2, signo: "<" },
  temperatura: { nombre: "Temperatura", unidad: "°C", dec: 1, signo: "≥" },
};

// Enlaza cada falla con su equipo
EQUIPOS.forEach((e, i) => { e.i = i; e.fallas = []; });
const POR_ID = Object.fromEntries(EQUIPOS.map(e => [e.id, e]));
FLOTA.fallas.forEach(f => { f.dia = diaDe(f.f); f.equipo = POR_ID[f.eq]; f.equipo.fallas.push(f); });

// ---------------------------------------------------------------- lectura de datos
const suma = (lista, fn) => lista.reduce((s, x) => s + fn(x), 0);
const equiposDe = tipo => tipo === "Todos" ? EQUIPOS : EQUIPOS.filter(e => e.tipo === tipo);
const pos = (e, dia) => e.i * N_DIAS + dia;                 // posición en las columnas diarias
const leer = (col, e, dia) => { const v = D[col][pos(e, dia)]; return v === null ? null : v / 100; };
const estadoDe = (e, dia) => ESTADOS[+D.estado[pos(e, dia)]];
const nivelSensor = (s, e, dia) => +D["al_" + s][pos(e, dia)];
const umbral = (s, e) => s === "temperatura" ? CFG.umbrales.temperatura[e.tipo] : CFG.umbrales[s];
const fallaQueInicia = (e, dia) => e.fallas.find(f => f.dia === dia);
const ultimaFalla = (e, dia) => e.fallas.filter(f => f.dia <= dia).at(-1);
const inicioDeAnio = dia => diaDe(isoDe(dia).slice(0, 4) + "-01-01");
const fallasEntre = (equipos, desde, hasta) => equipos.flatMap(e => e.fallas.filter(f => f.dia >= desde && f.dia <= hasta));

// ---------------------------------------------------------------- indicadores
// Suma una columna diaria para varios equipos entre dos días (incluidos)
function sumaCol(col, equipos, desde, hasta) {
  let total = 0;
  for (const e of equipos) for (let d = Math.max(0, desde); d <= hasta; d++) total += D[col][pos(e, d)] || 0;
  return total / 100;
}
const horasNominales = (equipos, desde, hasta) => 24 * equipos.length * (hasta - Math.max(0, desde) + 1);
const disponibilidad = (equipos, desde, hasta) =>
  100 * sumaCol("disponibles", equipos, desde, hasta) / horasNominales(equipos, desde, hasta);

function colorDisp(v) {
  const u = CFG.umbrales.disponibilidad;
  return v >= u.verde ? "normal" : v >= u.rojo ? "amarillo" : "rojo";
}

// Indicadores de un grupo de equipos en un período (siempre cociente de sumas)
function indicadores(equipos, desde, hasta) {
  const fallas = fallasEntre(equipos, desde, hasta);
  const disponibles = sumaCol("disponibles", equipos, desde, hasta);
  const noProg = sumaCol("no_prog", equipos, desde, hasta);
  const equipoAnios = equipos.length * (hasta - desde + 1) / 365.25;
  const n = fallas.length, costo = suma(fallas, f => f.c);
  return {
    disponibilidad: 100 * disponibles / horasNominales(equipos, desde, hasta),
    fallas: n, porAnio: n / equipoAnios, noProg, costo, costoAnio: costo / equipoAnios,
    mtbf: n ? disponibles / n : null, mttr: n ? noProg / n : null,
  };
}

// ---------------------------------------------------------------- sensores y alertas
function lecturaSensor(s, e, dia) {
  const valor = leer(s, e, dia), nivel = nivelSensor(s, e, dia), u = umbral(s, e);
  const limite = nivel === 2 ? u.rojo : u.amarillo;         // el umbral que superó, o el primero que superaría
  const cercania = valor === null ? 0 : s === "presion" ? u.amarillo / valor : valor / u.amarillo;
  return { s, ...SENSORES[s], valor, nivel, limite, cercania };
}
const lecturas = (e, dia) => Object.keys(SENSORES).map(s => lecturaSensor(s, e, dia));
const sensoresEnAlerta = (e, dia) => lecturas(e, dia).filter(x => x.nivel > 0)
  .sort((a, b) => b.nivel - a.nivel || b.cercania - a.cercania);
// El sensor más crítico: el que está en alerta o, si no hay, el más cercano a su umbral amarillo
const sensorCritico = (e, dia) => sensoresEnAlerta(e, dia)[0]
  || lecturas(e, dia).filter(x => x.valor !== null).sort((a, b) => b.cercania - a.cercania)[0] || null;

function accionSugerida(estado, sensores, dias) {
  if (estado === "falla") return CFG.acciones.falla;
  if (!sensores.length) return "";
  const texto = sensores.map(x => CFG.acciones[x.s]).join(" · ");
  return (estado === "rojo" || dias >= 2 ? "PRIORITARIO: " : "") + texto;
}
// Foto de un equipo en un día: todo lo que muestran las tablas de alertas
function foto(e, dia) {
  const estado = estadoDe(e, dia), sensores = sensoresEnAlerta(e, dia), dias = D.dias_alerta[pos(e, dia)];
  return { e, estado, sensores, dias, inicia: fallaQueInicia(e, dia), accion: accionSugerida(estado, sensores, dias) };
}
// En falla, rojo, amarillo; dentro de cada grupo, primero los que llevan más días seguidos
const alertasActivas = (equipos, dia) => equipos.map(e => foto(e, dia)).filter(x => x.estado !== "normal")
  .sort((a, b) => ESTADOS.indexOf(b.estado) - ESTADOS.indexOf(a.estado) || b.dias - a.dias || (a.e.id < b.e.id ? -1 : 1));

function conteoEstados(equipos, dia) {
  const n = { normal: 0, amarillo: 0, rojo: 0, falla: 0 };
  equipos.forEach(e => n[estadoDe(e, dia)]++);
  return n;
}

// ---------------------------------------------------------------- backtest y escenario
// Lee la combinación ya evaluada en Python y la expresa en porcentajes
function backtest(tipo, nivel, persistencia, ventana) {
  const r = ANALISIS.backtest[[tipo, nivel, persistencia, ventana].join("|")];
  const p = (parte, total) => total ? 100 * parte / total : null;
  return {
    ...r, precision: p(r.aciertos, r.alertas), cobertura: p(r.fallas_avisadas, r.fallas), porDia: r.alertas / r.dias,
    sinAlerta: p(r.sin_alerta_con_falla, r.sin_alerta),
    azar: p(r.aciertos + r.sin_alerta_con_falla, r.alertas + r.sin_alerta),
  };
}
// Escenario: se evita un % de las fallas que avisaron (promedio anual 2023–2025)
function escenario(pctEvitado, equipos = EQUIPOS) {
  const conSenal = fallasEntre(equipos, 0, N_DIAS - 1).filter(f => f.av), k = pctEvitado / 100 / 3;
  return { costo: k * suma(conSenal, f => f.c), urgencia: k * suma(conSenal, f => f.urg), horas: k * suma(conSenal, f => f.h) };
}
