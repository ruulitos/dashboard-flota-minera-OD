// Página 9 · Exportar resumen semanal (HU10): Excel con un clic y PDF desde la impresión del navegador.
PAGINAS.exportar = {
  menu: "Exportar", titulo: "Resumen semanal",

  // KPI de la semana que termina en la fecha de corte y de la semana anterior
  semana(hasta) {
    const desde = Math.max(0, hasta - 6);
    if (hasta < 0) return null;
    const grupo = equiposDe(S.tipo), k = indicadores(grupo, desde, hasta), fallas = fallasEntre(grupo, desde, hasta);
    const efectivas = sumaCol("efectivas", grupo, desde, hasta), disponibles = sumaCol("disponibles", grupo, desde, hasta);
    return { ...k, desde, hasta, lista: fallas.sort((a, b) => a.dia - b.dia), utilizacion: 100 * efectivas / disponibles, uebd: 100 * efectivas / horasNominales(grupo, desde, hasta),
      efectivas, urgencia: suma(fallas, f => f.urg), conSenal: fallas.filter(f => f.av).length };
  },

  filasKpi() {
    const a = this.semana(S.dia), b = this.semana(S.dia - 7);
    return [["Disponibilidad mecánica (%)", "disponibilidad", 1], ["Utilización (%)", "utilizacion", 1], ["UEBD (%)", "uebd", 1], ["Horas efectivas (h)", "efectivas", 0], ["Horas fuera de servicio no programado (h)", "noProg", 0],
      ["Fallas iniciadas", "fallas", 0], ["Fallas con señal previa", "conSenal", 0], ["MTBF (h)", "mtbf", 0], ["MTTR (h)", "mttr", 1], ["Costo total de fallas (USD)", "costo", 0], ["Sobrecosto por urgencia (USD)", "urgencia", 0]]
      .map(([n, k, dec]) => ({ n, dec, a: a[k], b: b ? b[k] : null }));
  },

  html() {
    const s = this.semana(S.dia), alertas = alertasActivas(equiposDe(S.tipo), S.dia), rango = `${fecha(isoDe(s.desde))} al ${fecha(isoDe(s.hasta))}`;
    return encabezado("Resumen semanal de mantenimiento", `Semana del ${rango} · ${nombreGrupo()}`)
      + `<div class="controles no-imprimir"><button id="b-excel" class="destacado">Descargar Excel</button><button id="b-pdf">Guardar como PDF</button>
        <span class="chico suave">Para el PDF, elige “Guardar como PDF” en la ventana de impresión.</span></div>
      <div class="rejilla r2">
        ${caja("Indicadores", tabla([{ t: "Indicador", f: f => f.n }, { t: "Esta semana", num: true, f: f => `<b>${num(f.a, f.dec)}</b>` }, { t: "Semana anterior", num: true, f: f => num(f.b, f.dec) }], this.filasKpi()))}
        ${caja(`Alertas activas al ${fecha(isoDe(S.dia))}`, tabla([{ t: "Equipo", f: x => enlaceEquipo(x.e.id) }, { t: "Estado", f: x => pildora(x.estado) + marcaInicio(x.inicia) }, { t: "Sensor", f: x => textoSensores(x, S.dia) },
          { t: "Valor (umbral)", f: textoValores }, { t: "Días", num: true, f: x => x.dias || "—" }], alertas, { sinFilas: "Sin alertas activas." }))}
      </div>
      ${caja("Fallas iniciadas en la semana", tabla([{ t: "Fecha", clase: "junto", f: f => fecha(f.f) }, { t: "Equipo", f: f => enlaceEquipo(f.eq) }, { t: "Sistema", f: f => f.s }, { t: "Duración", num: true, f: f => num(f.h, 1) + " h" },
        { t: "Señal previa", f: f => f.av ? `Sí, ${diasTexto(f.da)}` : "No" }, { t: "Costo total", num: true, f: f => usd(f.c) }], s.lista, { sinFilas: "No se iniciaron fallas en esta semana." }), "Costo total: repuestos, mano de obra, sobrecosto por urgencia y producción perdida.")}
      <p class="chico suave" style="margin-top:10px">Prototipo académico con datos sintéticos.</p>`;
  },

  hojasExcel() {
    const s = this.semana(S.dia), nota = `Semana del ${fecha(isoDe(s.desde))} al ${fecha(isoDe(s.hasta))} · ${nombreGrupo()} · prototipo académico con datos sintéticos`;
    const red = (v, d) => v === null ? "—" : Number(v.toFixed(d));
    return [
      { nombre: "Resumen", titulo: "Resumen semanal de mantenimiento", nota, anchos: [44, 16, 18], columnas: ["Indicador", "Esta semana", "Semana anterior"],
        filas: this.filasKpi().map(f => [f.n, red(f.a, f.dec), red(f.b, f.dec)]) },
      { nombre: "Alertas activas", titulo: "Alertas activas", nota, anchos: [10, 18, 18, 12, 28, 34, 14, 70], columnas: ["Equipo", "Tipo", "Modelo", "Estado", "Sensor", "Valor (umbral)", "Días seguidos", "Acción sugerida (validar)"],
        filas: alertasActivas(equiposDe(S.tipo), S.dia).map(x => [x.e.id, x.e.tipo, x.e.modelo, NOMBRE_ESTADO[x.estado], x.sensores.map(q => q.nombre).join(", "),
          x.sensores.map(q => `${num(q.valor, q.dec)} ${q.unidad} (${q.signo} ${num(q.limite, 1)})`).join(", "), x.dias, x.accion]) },
      { nombre: "Fallas de la semana", titulo: "Fallas iniciadas en la semana", nota, anchos: [12, 10, 18, 30, 13, 14, 16, 16, 16, 18, 18],
        columnas: ["Fecha", "Equipo", "Tipo", "Sistema", "Duración (h)", "Señal previa", "Repuestos (USD)", "Mano obra (USD)", "Urgencia (USD)", "Prod. perdida (USD)", "Costo total (USD)"],
        filas: s.lista.map(f => [fecha(f.f), f.eq, f.equipo.tipo, f.s, f.h, f.av ? `Sí, ${f.da} d` : "No", f.rep, f.mo, f.urg, f.prod, f.c]) },
    ];
  },

  graficos() {
    $("b-excel").onclick = () => Excel.descargar(`resumen_semanal_${isoDe(S.dia)}.xlsx`, this.hojasExcel());
    $("b-pdf").onclick = () => window.print();
  },
};
