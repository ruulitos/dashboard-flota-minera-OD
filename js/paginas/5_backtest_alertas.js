// Página 5 · Desempeño de las alertas (backtest): demuestra KR3.1, KR3.2 y KR3.3.
PAGINAS.backtest = {
  menu: "Backtest", titulo: "Desempeño de las alertas",

  html() {
    const b = backtest(S.tipo, S.nivel, S.persistencia, S.ventana), b2 = backtest(S.tipo, S.nivel, 2, S.ventana), meta = CFG.backtest;
    const fallas = fallasEntre(equiposDe(S.tipo), 0, N_DIAS - 1), techo = 100 * fallas.filter(f => f.av).length / fallas.length;
    const media = k => suma(fallas, f => f[k]) / fallas.length, cumple = (v, m) => v >= m ? "normal" : "rojo";
    const esDelEquipo = S.ventana === meta.ventana && S.persistencia === meta.persistencia && S.nivel === meta.nivel;
    const dias = S.ventana === 1 ? "el día siguiente" : `los ${S.ventana} días siguientes`;
    return encabezado("¿Funcionan las alertas?", `Backtest 2023–2025 · ${nombreGrupo()} · no depende de la fecha de corte`)
      + `<div class="controles">
        <span><span class="titulo">Ventana de anticipación (días)</span>${opciones("ventana", [1, 2, 3, 4, 5, 6, 7].map(n => [n, n]))}</span>
        <span><span class="titulo">Días seguidos en alerta</span>${opciones("persistencia", [[1, "1"], [2, "2"], [3, "3"]])}</span>
        <span><span class="titulo">Nivel mínimo</span>${opciones("nivel", [[1, "Amarillo"], [2, "Solo rojo"]])}</span>
        ${esDelEquipo ? '<span class="pildora borde">Definición elegida por el equipo</span>' : '<button id="b-volver">Volver a la definición del equipo</button>'}</div>
      <div class="rejilla kpis">
        ${tarjeta("KR3.2 Precisión", pct(b.precision), `Alertas con falla en ${dias}. Meta ≥ ${meta.meta_precision} %`, cumple(b.precision, meta.meta_precision))}
        ${tarjeta("Precisión con 2 días seguidos", pct(b2.precision), `Pero la cobertura queda en ${pct(b2.cobertura)}`)}
        ${tarjeta("KR3.1 Cobertura", pct(b.cobertura), `Fallas que avisaron antes. Meta ≥ ${meta.meta_cobertura} %`, cumple(b.cobertura, meta.meta_cobertura))}
        ${tarjeta("KR3.3 Tiempo de detección", `<span style="font-size:23px">${num(media("dr"), 2)} → ${num(media("dm"), 2)} h</span>`, "El segundo valor es un <b>supuesto</b>, no medido")}
        ${tarjeta("Alertas por día", num(b.porDia, 1), `En ${nombreGrupo()}: más alertas, más riesgo de fatiga`)}
      </div>
      <div class="rejilla r32">
        ${caja("Compromiso entre precisión y cobertura", lienzo("g-compromiso"), "Cada punto es una ventana de 1 a 7 días. El área verde cumple ambas metas. Pasa el cursor para ver cada combinación.")}
        ${caja("Qué pasó con las alertas y las fallas", this.confusion(b))}
      </div>
      <div class="rejilla r2">
        ${caja("Cobertura por sistema afectado", lienzo("g-sistemas"), "Barra: cobertura del backtest con los controles de arriba. ◆ Señal previa según la hoja Fallas (días consecutivos hasta la falla).")}
        ${caja("Cobertura y precisión por tipo de equipo", this.porTipo(), "Unos sistemas avisan y otros no, por eso la meta de cobertura es global y no por sistema.")}
      </div>
      <div class="rejilla r2">
        ${caja("Línea base: ¿qué pasa sin alerta?", `<p>Probabilidad de que un equipo inicie una falla en ${dias}:</p>${lienzo("g-base")}
          <p class="chico"><b>Diferencia con el informe:</b> el informe llama “sin alerta” al 10,1 %. Con los datos, 10,1 % es la tasa de un día <b>cualquiera</b> (azar); en días sin alerta es 6,8 % (flota completa, 3 días).</p>`)}
        ${caja("Lectura adicional: alertas que todavía anticipan", `${lienzo("g-dias")}<p class="chico">La definición del informe cuenta también las alertas del mismo día en que la falla ya empezó (563 de 2.429).
          Sin ellas la precisión global es ${pct(ANALISIS.dias_seguidos.precision_total)} y sube con cada día seguido. <b>Cuidado:</b> la base sintética genera señales que casi siempre terminan en falla; en una faena real sería menor.</p>`,
          "Precisión a 3 días según cuántos días seguidos lleva la alerta, toda la flota.")}
      </div>
      ${aviso(`<b>Dos cifras de cobertura, dos definiciones.</b> El ${pct(backtest("Todos", 1, 1, 3).cobertura)} cuenta cualquier alerta en los 3 días previos. El 49,5 % de la hoja Fallas exige que la alerta siga activa hasta el día anterior a la falla${
        S.tipo === "Todos" ? "" : ` (${pct(techo)} en ${S.tipo})`}. Ambas superan la meta de 45 %.`)}`;
  },

  confusion(b) {
    const fila = (texto, n, total, nota) => `<tr><td><b>${texto}</b><br><span class="chico suave">${nota}</span></td><td class="num" style="font-size:20px;font-weight:700">${num(n)}</td><td class="num">${pct(total ? 100 * n / total : null)}</td></tr>`;
    return `<div class="tabla"><table><tbody>
      ${fila("Alertas que terminaron en falla", b.aciertos, b.alertas, `de ${num(b.alertas)} días-equipo en alerta`)}
      ${fila("Falsas alertas", b.alertas - b.aciertos, b.alertas, "revisiones que no encontraron falla en la ventana")}
      ${fila("Fallas sin alerta previa", b.fallas - b.fallas_avisadas, b.fallas, `de ${num(b.fallas)} fallas: lo que el tablero no ve`)}
      </tbody></table></div><p class="chico suave" style="margin-top:10px">Son ${num(b.porDia, 1)} alertas por día. Si el supervisor recibe demasiadas, deja de mirarlas.</p>`;
  },

  porTipo() {
    const filas = ["Todos", ...CFG.tipos].map(t => ({ t, ...backtest(t, S.nivel, S.persistencia, S.ventana) }));
    return tabla([{ t: "Tipo", f: f => f.t === "Todos" ? "<b>Toda la flota</b>" : f.t }, { t: "Cobertura", num: true, f: f => pct(f.cobertura) }, { t: "Precisión", num: true, f: f => pct(f.precision) },
      { t: "Fallas", num: true, f: f => num(f.fallas) }, { t: "Alertas por día", num: true, f: f => num(f.porDia, 2) }], filas);
  },

  graficos() {
    const meta = CFG.backtest, punto = (p, v) => backtest(S.tipo, S.nivel, p, v), ventanas = [1, 2, 3, 4, 5, 6, 7];
    const trazas = [1, 2, 3].map(p => {
      const r = ventanas.map(v => punto(p, v));
      return { name: p === 1 ? "1 día en alerta" : `${p} días seguidos`, x: r.map(q => q.cobertura), y: r.map(q => q.precision), mode: "lines+markers",
        line: { color: AZULES[p], width: 2 }, marker: { size: 8 }, customdata: ventanas, hovertemplate: "Ventana de %{customdata} días<br>cobertura %{x:.1f} % · precisión %{y:.1f} %<extra>%{fullData.name}</extra>" };
    });
    const elegido = punto(S.persistencia, S.ventana), equipo = backtest(S.tipo, meta.nivel, meta.persistencia, meta.ventana);
    trazas.push({ name: "Selección actual", x: [elegido.cobertura], y: [elegido.precision], mode: "markers", marker: { size: 20, symbol: "circle-open", color: TEXTO, line: { width: 2.5 } }, hoverinfo: "skip" });
    trazas.push({ name: "Elegido por el equipo", x: [equipo.cobertura], y: [equipo.precision], mode: "markers", marker: { size: 15, symbol: "star", color: C.amarillo, line: { color: TEXTO, width: 1 } },
      hovertemplate: "Elegido por el equipo<br>cobertura %{x:.1f} % · precisión %{y:.1f} %<extra></extra>" });
    dibujar("g-compromiso", trazas, {
      showlegend: true, shapes: [{ type: "rect", x0: meta.meta_cobertura, x1: 100, y0: meta.meta_precision, y1: 100, fillcolor: "rgba(60,141,64,.12)", line: { color: C.normal, width: 1 }, layer: "below" }],
      annotations: [{ x: 99, y: 98, xanchor: "right", yanchor: "top", text: "cumple la meta: cobertura ≥ 45 %, precisión ≥ 60 %", showarrow: false, font: { size: 11.5, color: SUAVE } }],
      xaxis: { title: { text: "Cobertura (%)", font: { size: 12 } }, range: [0, 100] }, yaxis: { title: { text: "Precisión (%)", font: { size: 12 } }, range: [0, 100] },
    }, 380);

    // Cobertura por sistema: [nivel, persistencia, ventana, tipo, sistema, fallas, avisadas]
    const filas = ANALISIS.sistemas.filter(r => r[0] === S.nivel && r[1] === S.persistencia && r[2] === S.ventana && (S.tipo === "Todos" || r[3] === S.tipo));
    const fallas = fallasEntre(equiposDe(S.tipo), 0, N_DIAS - 1);
    const sistemas = [...new Set(filas.map(r => r[4]))].map(s => {
      const r = filas.filter(q => q[4] === s), n = suma(r, q => q[5]), v = 100 * suma(r, q => q[6]) / n, del = fallas.filter(f => f.s === s);
      return { n: s, v, t: "\u00a0\u00a0\u00a0" + pct(v, 0), ref: 100 * del.filter(f => f.av).length / del.length };
    }).sort((a, b) => b.v - a.v);
    barrasH("g-sistemas", sistemas, { alto: 290, layout: { xaxis: { range: [0, 112], showgrid: false, showticklabels: false } },
      extra: [{ x: sistemas.map(s => s.ref), y: sistemas.map(s => s.n), mode: "markers", marker: { symbol: "diamond", size: 10, color: TEXTO, line: { color: "#fff", width: 1.5 } }, hovertemplate: "%{y}: señal previa %{x:.1f} %<extra></extra>" }] });
    barrasH("g-base", [{ n: "Con alerta", v: elegido.precision, t: pct(elegido.precision) }, { n: "Un día cualquiera (azar)", v: elegido.azar, t: pct(elegido.azar), color: GRIS }, { n: "Sin alerta", v: elegido.sinAlerta, t: pct(elegido.sinAlerta), color: GRIS }], { alto: 140 });
    const q = ANALISIS.dias_seguidos;
    barrasV("g-dias", q.dias.map((n, i) => ({ n: n === 1 ? "1 día" : n === 5 ? "5 o más" : n + " días", v: q.precision[i], t: `${num(q.precision[i])} %<br>(${q.alertas[i]})` })), { alto: 200 });
    if ($("b-volver")) $("b-volver").onclick = () => { S.ventana = meta.ventana; S.persistencia = meta.persistencia; S.nivel = meta.nivel; dibujarPagina(); };
  },
};
