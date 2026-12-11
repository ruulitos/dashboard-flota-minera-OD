// Página 7 · Análisis de flota y hallazgos (2023–2025, no depende de la fecha de corte).
PAGINAS.analisis = {
  menu: "Análisis", titulo: "Análisis de flota y hallazgos",

  // La hoja Hallazgos escribe los números con formato inglés: se pasan al chileno
  aChileno: t => t.replace(/(\d)([.,])(?=\d)/g, (_, d, s) => d + (s === "." ? "," : ".")),

  html() {
    const g = ANALISIS.flota.por_tipo[S.tipo], f = ANALISIS.flota, total = suma(g.uso, u => u.horas), o = f.ola, oh = f.overhaul;
    return encabezado("Análisis de flota y hallazgos", `2023–2025 · ${nombreGrupo()}`)
      + `<div class="rejilla r2">
        ${caja("Uso del tiempo nominal", lienzo("g-uso"), `${num(total)} horas en tres años.`)}
        ${caja("Envejecimiento: fallas por equipo-año según edad", lienzo("g-edad"), "Años cumplidos a la fecha de cada registro. Entre paréntesis, la disponibilidad.")}
      </div>
      <div class="rejilla r2">
        ${caja("Estacionalidad: fallas por mil equipo-días", lienzo("g-mes"), `En color, el verano: ${g.estacion.verano_vs_resto_pct >= 0 ? "+" : ""}${num(g.estacion.verano_vs_resto_pct, 0)} % frente al resto del año.`)}
        ${caja("Comparación de CAEX por modelo", tabla([{ t: "Modelo", f: m => `<b>${m.modelo}</b> <span class="suave">(${m.equipos})</span>` }, { t: "Disponibilidad", num: true, f: m => pct(m.disponibilidad) },
          { t: "Fallas por equipo-año", num: true, f: m => num(m.fallas_equipo_anio, 1) }, { t: "Consumo (L/h)", num: true, f: m => num(m.consumo_l_h) }], f.caex),
          "El 980E-5 tiene la mejor disponibilidad y menos fallas. El consumo depende del tamaño: 797F y 980E-5 cargan ~363 t, el 930E ~290 t y el 793F ~232 t.")}
      </div>
      <div class="rejilla r2">
        ${caja("Ola de calor de 2024 en CAEX: temperatura ambiente (°C)", lienzo("g-ola-temp"), `Del 10-01 al 20-02-2024: ${num(o.temp_evento, 1)} °C, frente a ${num(o.temp_otros_anios, 1)} °C en las mismas fechas de otros años.`)}
        ${caja("Ola de calor de 2024 en CAEX: fallas por mil equipo-días", lienzo("g-ola-fallas"), `Durante el evento: ${num(o.tasa_evento, 1)} frente a ${num(o.tasa_promedio, 1)} de promedio (${num(o.tasa_evento / o.tasa_promedio, 1)} veces). De ${o.fallas_evento} fallas, ${num(o.pct_motor_refrigeracion)} % fue de motor o refrigeración.`)}
      </div>
      ${caja(`Overhauls: ${oh.equipos} equipos`, lienzo("g-overhaul"), `Disponibilidad semanal alrededor del overhaul (semana 0: equipo detenido). Las fallas por mil equipo-días bajan de <b>${num(oh.tasa_antes, 1)}</b> en los 150 días previos a <b>${num(oh.tasa_despues, 1)}</b> en los 150 posteriores.`)}
      <div style="height:14px"></div>
      ${caja("Los 15 hallazgos de la base", tabla([{ t: "N.º", num: true, f: h => h[0] }, { t: "Categoría", f: h => h[1] }, { t: "Hallazgo", f: h => h[2] }, { t: "Cifra clave", f: h => `<b>${this.aChileno(h[3])}</b>` }, { t: "Detalle", f: h => this.aChileno(h[4]) }], ANALISIS.hallazgos),
        "Texto original de la hoja Hallazgos. <b>Ojo con los hallazgos 1 y 2:</b> la hoja da 8,1 y 18,7 fallas por equipo-año (2,3 veces) porque cuenta las fallas con una definición de edad y los equipos con otra. Con una sola definición son 11,1 y 15,1 (1,4 veces), que es lo que muestra el gráfico de envejecimiento; la disponibilidad va de 95,3 % a 93,4 %.")}`;
  },

  graficos() {
    const f = ANALISIS.flota, g = f.por_tipo[S.tipo], o = f.ola, oh = f.overhaul;
    barrasH("g-uso", g.uso.map(u => ({ n: u.uso, v: u.pct, t: `${pct(u.pct)} · ${num(u.horas)} h` })), { alto: 240 });
    barrasV("g-edad", g.edad.map(t => ({ n: t.tramo + " años", v: t.fallas_equipo_anio, t: `${num(t.fallas_equipo_anio, 1)}<br>(${pct(t.disponibilidad)})` })), { alto: 240 });
    barrasV("g-mes", g.estacion.mes.map((v, i) => ({ n: MES_CORTO[i], v, t: num(v), color: [11, 0, 1].includes(i) ? C.linea : GRIS })), { alto: 240 });

    const x = o.meses.map(m => m + "-01"), evento = [{ type: "rect", x0: "2024-01-01", x1: "2024-02-29", yref: "paper", y0: 0, y1: 1, fillcolor: "rgba(192,57,43,.12)", line: { width: 0 }, layer: "below" }];
    const eje = { type: "date", tickformat: "%m-%Y", nticks: 7, showgrid: false };
    const serie = (id, y, u) => dibujar(id, [{ x, y, mode: "lines+markers", line: { color: C.linea, width: 2 }, marker: { size: 6 }, hovertemplate: `%{x|%m-%Y}: %{y:.1f} ${u}<extra></extra>` }], { shapes: evento, xaxis: eje, yaxis: { rangemode: "tozero" } }, 230);
    serie("g-ola-temp", o.temp_mes, "°C");
    serie("g-ola-fallas", o.tasa_mes, "por mil");

    dibujar("g-overhaul", [{ x: oh.semana, y: oh.disp_semana, mode: "lines+markers", line: { color: C.linea, width: 2 }, marker: { size: 6 }, hovertemplate: "Semana %{x}: %{y:.1f} %<extra></extra>" }],
      { xaxis: { title: { text: "Semanas antes (−) y después del overhaul", font: { size: 12 } }, showgrid: false, dtick: 4 }, yaxis: { range: [-4, 104], ticksuffix: " %" } }, 260);
  },
};
