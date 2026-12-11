// Página 4 · Impacto económico (HU08).
PAGINAS.costos = {
  menu: "Costos", titulo: "Impacto económico",

  datos() {
    const hasta = S.periodo === "corte" ? S.dia : N_DIAS - 1, grupo = equiposDe(S.tipo);
    return { hasta, grupo, fallas: fallasEntre(grupo, 0, hasta), texto: S.periodo === "corte" ? `01-01-2023 al ${fecha(isoDe(hasta))}` : "2023–2025" };
  },

  html() {
    const { fallas, texto } = this.datos(), anio = isoDe(S.dia).slice(0, 4), delAnio = fallasEntre(equiposDe(S.tipo), inicioDeAnio(S.dia), S.dia);
    const total = suma(fallas, f => f.c), senal = suma(fallas.filter(f => f.av), f => f.c), urg = suma(fallas, f => f.urg);
    return encabezado("Impacto económico de las fallas", `${nombreGrupo()} · ${texto}`)
      + `<div class="controles"><span><span class="titulo">Período</span>${opciones("periodo", [["base", "Base completa 2023–2025"], ["corte", "Hasta la fecha de corte"]])}</span></div>
      <div class="rejilla kpis">
        ${tarjeta("Costo total de fallas", usdM(total), `${num(fallas.length)} fallas · ${fallas.length ? usd(total / fallas.length) : "—"} por falla`)}
        ${tarjeta(`Costo ${anio} a la fecha de corte`, usdM(suma(delAnio, f => f.c)), `${delAnio.length} fallas del 01-01 al ${fecha(isoDe(S.dia)).slice(0, 5)}`)}
        ${tarjeta("Sobrecosto por urgencia", usdM(urg), `${pct(total ? 100 * urg / total : null)} del costo total`)}
        ${tarjeta("Costo de fallas con señal previa", usdM(senal), `${pct(total ? 100 * senal / total : null)} del total: la parte que el tablero puede atacar`)}
      </div>
      <div class="rejilla r2">${caja("Costo de fallas por año (USD millones)", lienzo("g-anio"))}${caja("En qué se va el costo de una falla", lienzo("g-componentes"))}</div>
      <div class="rejilla r2">${caja("Costo por tipo de equipo", lienzo("g-tipo"), S.tipo === "Todos" ? "" : "Muestra toda la flota; en color, el tipo filtrado.")}
        ${caja("Costo por sistema afectado", lienzo("g-sistema"), "Ordenado de mayor a menor, con el % acumulado (Pareto).")}</div>
      <section class="caja" style="margin-bottom:14px"><h2>Simulador de ahorro <span class="pildora amarillo">Escenario, no pronóstico: datos sintéticos</span></h2>
        <label for="f-escenario">% del costo de fallas con señal que se logra evitar: <b id="t-pct"></b></label>
        <input type="range" id="f-escenario" min="0" max="50" step="5" value="${S.escenario}">
        <p><span id="t-ahorro" style="font-size:28px;font-weight:700"></span> <span class="suave">= costo de fallas con señal 2023–2025 ÷ 3 años × % evitado</span></p>
        <div id="t-referencias"></div></section>
      <div class="rejilla r2">
        ${caja("Mantención programada y correctiva: costo directo", lienzo("g-directo"), "Costo directo: no incluye producción perdida. No es comparable con el costo total de fallas de arriba.")}
        ${caja("Horas hasta detectar la falla", lienzo("g-deteccion"), `Promedio de ${nombreGrupo()}. La barra clara es un <b>supuesto del modelo, no medido</b>.`)}
      </div>`;
  },

  graficos() {
    const { fallas, grupo, hasta } = this.datos(), total = suma(fallas, f => f.c) || 1;
    const anios = ["2023", "2024", "2025"].filter(a => diaDe(a + "-01-01") <= hasta);
    barrasV("g-anio", anios.map(a => {
      const v = suma(fallas.filter(f => f.f.startsWith(a)), f => f.c), parcial = hasta < diaDe(a + "-12-31");
      return { n: a + (parcial ? " (parcial)" : ""), v, t: num(v / 1e6, 1) };
    }));
    const partes = [["Producción perdida", "prod"], ["Repuestos", "rep"], ["Sobrecosto por urgencia", "urg"], ["Mano de obra", "mo"]];
    barrasH("g-componentes", partes.map(([n, k]) => { const v = suma(fallas, f => f[k]); return { n, v, t: `${usdM(v)} · ${num(100 * v / total)} %` }; }), { alto: 230 });

    const todas = fallasEntre(EQUIPOS, 0, hasta), totalFlota = suma(todas, f => f.c) || 1;
    barrasH("g-tipo", CFG.tipos.map(t => { const v = suma(todas.filter(f => f.equipo.tipo === t), f => f.c);
      return { n: t, v, t: `${usdM(v)} · ${num(100 * v / totalFlota)} %`, color: S.tipo === "Todos" || S.tipo === t ? C.linea : GRIS }; }).sort((a, b) => b.v - a.v), { alto: 260 });
    const sistemas = [...new Set(FLOTA.fallas.map(f => f.s))].map(s => ({ n: s, v: suma(fallas.filter(f => f.s === s), f => f.c) })).sort((a, b) => b.v - a.v);
    let acumulado = 0;
    barrasH("g-sistema", sistemas.map(s => { acumulado += s.v; return { ...s, t: `${usdM(s.v)} · acum. ${num(100 * acumulado / total)} %` }; }), { alto: 260 });

    const ids = new Set(grupo.map(e => e.id)), prog = suma(FLOTA.mantenciones.filter(m => ids.has(m[0]) && diaDe(m[1]) <= hasta), m => m[3]);
    const corr = suma(fallas, f => f.rep + f.mo + f.urg);
    barrasH("g-directo", [{ n: "Correctiva", v: corr, t: usdM(corr) }, { n: "Programada", v: prog, t: usdM(prog) }], { alto: 150 });
    const media = (lista, k) => lista.length ? suma(lista, f => f[k]) / lista.length : 0, fila = (n, v, color) => ({ n, v, t: num(v, 2) + " h", color });
    barrasH("g-deteccion", [fila("Reactivo, noche", media(fallas.filter(f => f.t === "Noche"), "dr")), fila("Reactivo, promedio", media(fallas, "dr")),
      fila("Reactivo, día", media(fallas.filter(f => f.t !== "Noche"), "dr")), fila("Con monitoreo (supuesto)", media(fallas, "dm"), AZULES[1])], { alto: 150 });

    const control = $("f-escenario");
    control.oninput = () => { S.escenario = Number(control.value); this.mostrarEscenario(grupo); };
    this.mostrarEscenario(grupo);
  },

  mostrarEscenario(grupo) {
    $("t-pct").textContent = S.escenario + " %";
    $("t-ahorro").textContent = usdM(escenario(S.escenario, grupo).costo) + " al año";
    $("t-referencias").innerHTML = `<p class="chico suave">Referencias: ${[10, 20, 30].map(p => `${p} % → ${usdM(escenario(p, grupo).costo)}/año`).join(" · ")}</p>`;
  },
};
