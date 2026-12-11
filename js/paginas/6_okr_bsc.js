// Página 6 · OKR y Balanced Scorecard: el tablero del proyecto.
PAGINAS.okr = {
  menu: "OKR y BSC", titulo: "OKR y Balanced Scorecard",

  // Valor de cada KR calculado con la base (siempre flota completa) y, si corresponde, en el escenario
  valores() {
    const fin = N_DIAS - 1, anio25 = indicadores(EQUIPOS, diaDe("2025-01-01"), fin), esc = escenario(S.escenario), b = backtest("Todos", 1, 1, 3);
    const urg = suma(FLOTA.fallas, f => f.urg) / 3, horas25 = 24 * EQUIPOS.length * 365;
    const conDatos = EQUIPOS.filter(e => D.estado[pos(e, S.dia)] !== undefined && leer("combustible", e, S.dia) !== null).length;
    return {
      "KR1.1": { dec: 1, v: anio25.costo / 1e6, f: x => `USD ${num(x, 1)} M`, e: (anio25.costo - esc.costo) / 1e6 },
      "KR1.2": { dec: 1, v: urg / 1e6, f: x => `USD ${num(x, 1)} M`, e: (urg - esc.urgencia) / 1e6 },
      "KR2.1": { dec: 1, v: anio25.disponibilidad, f: x => pct(x), e: anio25.disponibilidad + 100 * esc.horas / horas25 },
      "KR2.2": { v: anio25.noProg, f: x => num(x) + " h", e: anio25.noProg - esc.horas },
      "KR3.1": { v: b.cobertura, f: x => pct(x) }, "KR3.2": { v: b.precision, f: x => pct(x) },
      "KR3.3": { v: suma(FLOTA.fallas, f => f.dm) / FLOTA.fallas.length, f: x => num(x, 2) + " h" },
      "KR4.1": { v: null }, "KR4.2": { v: conDatos, f: x => `${x} de 38` },
    };
  },

  avance(kr, x) {
    if (x.v === null) return { c: "borde", t: "Por medir con usuarios" };
    // Se compara con la misma precisión con que está escrita la meta (USD 2,4 M es 2,43 redondeado)
    const redondear = v => Number(v.toFixed(x.dec ?? 2));
    const cumple = v => kr.sentido === "max" ? redondear(v) <= kr.meta : redondear(v) >= kr.meta;
    if (kr.tipo === "Supuesto") return { c: "amarillo", t: "Cumple solo como supuesto" };
    if (kr.tipo === "Escenario") return cumple(x.e) ? { c: "amarillo", t: `Cumpliría con ${S.escenario} % evitado` } : { c: "rojo", t: `No llega con ${S.escenario} % evitado` };
    return cumple(x.v) ? { c: "normal", t: "Cumple" } : { c: "rojo", t: "No cumple" };
  },

  html() {
    const v = this.valores(), perspectivas = [...new Set(CFG.okr.map(k => k.perspectiva))];
    const columnas = [
      { t: "Resultado clave", clase: "ancha", f: k => `<b>${k.kr}</b> ${k.nombre}` }, { t: "Línea base", f: k => k.base }, { t: "Meta", clase: "junto", f: k => `<b>${k.meta_txt}</b>` },
      { t: "Valor con los datos", num: true, f: k => v[k.kr].v === null ? "—" : `<b>${v[k.kr].f(v[k.kr].v)}</b>` },
      { t: `Escenario ${S.escenario} %`, num: true, f: k => v[k.kr].e === undefined ? "—" : v[k.kr].f(v[k.kr].e) },
      { t: "Tipo", f: k => `<span class="pildora borde">${k.tipo}</span>` },
      { t: "Avance", f: k => { const a = this.avance(k, v[k.kr]); return `<span class="pildora ${a.c}">${a.t}</span>`; } },
    ];
    return encabezado("OKR y Balanced Scorecard", "Propósito: que ninguna falla de la flota tome por sorpresa al equipo de mantenimiento")
      + `<div class="controles"><span><span class="titulo">Escenario: % evitado de las fallas con señal</span>${opciones("escenario", [10, 20, 30].map(n => [n, n + " %"]))}</span>
        <span class="chico suave">Los KR se calculan sobre toda la flota, sin el filtro de tipo.</span></div>`
      + perspectivas.map(p => {
        const krs = CFG.okr.filter(k => k.perspectiva === p);
        return `<section class="caja" style="margin-bottom:14px"><h2>${p}</h2><p>${krs[0].objetivo}</p>${tabla(columnas, krs)}</section>`;
      }).join("")
      + aviso("<b>Qué se mide y qué no.</b> Los KR financieros y de disponibilidad dependen de que las alertas se traduzcan en intervenciones reales; un prototipo académico no puede medirlo. Por eso se presentan como escenario. El escenario supone que cada falla evitada ahorra su costo, su sobrecosto y sus horas de detención completas.")
      + `<div class="rejilla r2">${caja(`Disponibilidad mensual · ${nombreGrupo()}`, lienzo("g-okr-disp"), "Línea verde: meta KR2.1 de 94,9 %.")}${caja(`Horas fuera de servicio no programado por mes · ${nombreGrupo()}`, lienzo("g-okr-horas"), S.tipo === "Todos" ? "Línea verde: meta KR2.2 de 825 h por mes (9.900 h ÷ 12)." : "La meta de horas es para la flota completa.")}</div>`;
  },

  graficos() {
    const m = ANALISIS.mensual[S.tipo], eje = { type: "date", tickvals: m.mes.filter((_, i) => i % 6 === 0).map(x => x + "-01"), ticktext: m.mes.filter((_, i) => i % 6 === 0).map(x => `${MES_CORTO[+x.slice(5) - 1]} ${x.slice(0, 4)}`), showgrid: false };
    const x = m.mes.map(k => k + "-01");
    dibujar("g-okr-disp", [{ x, y: m.disp, mode: "lines+markers", line: { color: C.linea, width: 2 }, marker: { size: 6 }, hovertemplate: "%{x|%m-%Y}: %{y:.1f} %<extra></extra>" }],
      { ...conLineas(lineaH(94.9, C.normal, "")), xaxis: eje, yaxis: { ticksuffix: " %", range: [Math.min(90, ...m.disp) - .5, Math.max(98, ...m.disp) + .5] } }, 270);
    dibujar("g-okr-horas", [{ type: "bar", x, y: m.no_prog, marker: { color: C.linea, cornerradius: 3 }, hovertemplate: "%{x|%m-%Y}: %{y:,.0f} h<extra></extra>" }],
      { ...(S.tipo === "Todos" ? conLineas(lineaH(9900 / 12, C.normal, "")) : {}), xaxis: eje, yaxis: { ticksuffix: " h", range: [0, Math.max(...m.no_prog) * 1.1] }, bargap: .25 }, 270);
  },
};
