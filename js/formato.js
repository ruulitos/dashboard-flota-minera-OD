// Formato chileno (coma decimal, punto de miles) y manejo de fechas.
const MES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIA_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function num(x, dec = 0) {
  if (x === null || x === undefined || !isFinite(x)) return "—";
  const [entero, decimales] = Math.abs(x).toFixed(dec).split(".");
  const signo = x < 0 && Number(Math.abs(x).toFixed(dec)) !== 0 ? "−" : "";
  return signo + entero.replace(/\B(?=(\d{3})+$)/g, ".") + (decimales ? "," + decimales : "");
}
const pct = (x, dec = 1) => { const t = num(x, dec); return t === "—" ? t : t + "\u00a0%"; };          // \u00a0: espacio que no corta la línea
const usd = x => "USD\u00a0" + num(x);
const usdM = (x, dec = 1) => "USD\u00a0" + num(x / 1e6, dec) + "\u00a0M";

// Internamente una fecha es "2025-02-07" o el n.º de día contado desde el 01-01-2023
const MS_DIA = 86400000;
const DIA_CERO = Date.parse(FLOTA.inicio + "T00:00:00Z");
const diaDe = iso => Math.round((Date.parse(iso + "T00:00:00Z") - DIA_CERO) / MS_DIA);
const isoDe = dia => new Date(DIA_CERO + dia * MS_DIA).toISOString().slice(0, 10);
const fecha = iso => iso.split("-").reverse().join("-");
const diaSemana = iso => DIA_SEMANA[new Date(iso + "T00:00:00Z").getUTCDay()];

// Estación austral con el mismo criterio de la base (por mes completo)
function estacion(iso) {
  const mes = Number(iso.slice(5, 7));
  if ([12, 1, 2].includes(mes)) return "verano";
  return mes <= 5 ? "otoño" : mes <= 8 ? "invierno" : "primavera";
}
