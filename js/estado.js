// Estado compartido: lo que el usuario tiene seleccionado. Afecta a todas las páginas.
const PAGINAS = {};
const S = {
  pagina: "resumen", tipo: "Todos", dia: diaDe(CFG.corte), soloAlerta: false, eq: "PL-01",
  filtroAlertas: "todas", dias: 30, historial: "5", periodo: "base", escenario: CFG.escenario,
  ventana: CFG.backtest.ventana, persistencia: CFG.backtest.persistencia, nivel: CFG.backtest.nivel,
};
// Equipos visibles según el tipo elegido y la opción "Solo con alerta"
const listaEquipos = () => equiposDe(S.tipo).filter(e => !S.soloAlerta || estadoDe(e, S.dia) !== "normal");
const nombreGrupo = () => S.tipo === "Todos" ? "toda la flota" : S.tipo;
