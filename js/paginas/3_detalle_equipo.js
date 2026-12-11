// Página 3 · Detalle de equipo (HU06, HU07, HU12).
PAGINAS.detalle = {
  menu: "Detalle", titulo: "Detalle de equipo",

  html() {
    const e = POR_ID[S.eq], x = foto(e, S.dia), iso = isoDe(S.dia);
    const edad = (Date.parse(iso) - Date.parse(e.ingreso)) / MS_DIA / 365.25;
    const estado = NOMBRE_ESTADO[x.estado].toUpperCase() + (x.sensores.length ? " · " + x.sensores.map(s => s.nombre.toLowerCase()).join(", ") : "");
    const lista = listaEquipos().some(q => q.id === e.id) ? listaEquipos() : [e, ...listaEquipos()];
    const selector = `<select id="f-equipo" aria-label="Equipo">${lista.map(q =>
      `<option value="${q.id}" ${q.id === e.id ? "selected" : ""}>${q.id} · ${q.tipo} ${q.modelo}</option>`).join("")}</select>`;
    const desde = Math.max(0, S.dia - S.dias + 1), corto = S.dia + 1 < S.dias;
    return `<div class="controles"><span><span class="titulo">Equipo</span>${selector}</span>
        <span><span class="titulo">Ver últimos</span>${opciones("dias", [[30, "30 días"], [60, "60 días"], [90, "90 días"]])}</span></div>
      <div class="encabezado"><h1>${e.id} · ${e.tipo} ${e.marca} ${e.modelo}</h1>${pildora(x.estado, estado)}
        <span class="suave">Ingresó en ${e.anio} · ${num(edad, 1)} años al ${fecha(iso)}</span></div>
      ${x.inicia ? aviso(`<b>Hoy empezó una falla:</b> ${x.inicia.s}, ${num(x.inicia.h, 1)} h de detención, costo total ${usd(x.inicia.c)}. ${x.inicia.av
        ? `La alerta avisó ${diasTexto(x.inicia.da)} antes.` : "No hubo señal previa."}`) : ""}
      ${x.accion ? `<p><b>Acción sugerida</b> <span class="suave">(validar con mantenimiento):</span> ${x.accion}</p>` : ""}
      <div class="rejilla kpis">${this.tarjetas(e, x)}</div>
      <div class="rejilla r3">
        ${caja("Temperatura máxima de motor (°C)", lienzo("g-temperatura"))}
        ${caja("Vibración (mm/s)", lienzo("g-vibracion"))}
        ${caja("Presión de aceite (bar)", lienzo("g-presion"))}
      </div>
      <p class="chico suave">✕ y línea vertical: día en que empezó una falla. Los cortes de la línea son días con el motor detenido, sin lectura válida.${
        corto ? ` Solo hay ${S.dia + 1} días de historia en esta fecha.` : ""}</p>
      <div class="rejilla r2">
        ${caja("Historial de fallas", this.historial(e))}
        ${caja(`Mantenciones programadas, ${S.dia - desde + 1} días`, this.mantenciones(e, desde))}
      </div>
      ${this.pares(e)}`;
  },

  tarjetas(e, x) {
    const d = S.dia, disp = disponibilidad([e], d - 6, d), anio = indicadores([e], inicioDeAnio(d), d), s = sensorCritico(e, d);
    const grupo = equiposDe(S.tipo), comb = leer("combustible", e, d), media = suma(grupo, q => leer("combustible", q, d)) / grupo.length;
    const notaFallas = anio.fallas ? `MTBF ${num(anio.mtbf)} h · MTTR ${num(anio.mttr, 1)} h` : "Sin fallas en el año: MTBF no calculable";
    return tarjeta("Disponibilidad 7 días", pct(disp), "Meta ≥ 94 %", colorDisp(disp))
      + (s ? tarjeta(`${s.nombre} hoy`, `${num(s.valor, s.dec)} ${s.unidad}`,
        `Umbral ${ESTADOS[s.nivel || 1]} ${s.signo} ${num(s.limite, 1)} · ${x.dias ? diasTexto(x.dias) + " en alerta" : "sin alerta"}`, ESTADOS[s.nivel])
        : tarjeta("Sensores hoy", "—", "Motor detenido: sin lectura válida", "falla"))
      + tarjeta(`Fallas en ${isoDe(d).slice(0, 4)}`, anio.fallas, notaFallas)
      + tarjeta("Combustible hoy", pct(comb), `Promedio de ${nombreGrupo()}: ${pct(media)}`);
  },

  historial(e) {
    const todas = e.fallas.filter(f => f.dia <= S.dia).reverse(), filas = S.historial === "todas" ? todas : todas.slice(0, 5);
    return tabla([
      { t: "Fecha", clase: "junto", f: f => fecha(f.f) }, { t: "Sistema", f: f => f.s },
      { t: "Duración", num: true, f: f => num(f.h, 1) + " h" }, { t: "Costo total", num: true, f: f => usd(f.c) },
      { t: "¿Hubo señal previa?", f: f => f.av ? `Sí, ${diasTexto(f.da)} antes` : "No" },
    ], filas, { sinFilas: "Este equipo no registra fallas hasta la fecha de corte." })
      + (todas.length > 5 ? `<p style="margin-top:8px">${opciones("historial", [[5, "Últimas 5"], ["todas", `Ver las ${todas.length}`]])}</p>` : "");
  },

  mantenciones(e, desde) {
    const previas = FLOTA.mantenciones.filter(m => m[0] === e.id && diaDe(m[1]) <= S.dia), ultima = previas.at(-1);
    this.enPeriodo = previas.filter(m => diaDe(m[1]) >= desde);
    const pie = ultima ? `<p class="chico suave">Última: ${ultima[2]} el ${fecha(ultima[1])}, costo directo ${usd(ultima[3])}.</p>` : "";
    return (this.enPeriodo.length ? lienzo("g-mantenciones") : vacio("Sin mantenciones programadas en este período.")) + pie;
  },

  // Comparación con sus pares (HU12): desde el inicio de la base hasta la fecha de corte
  pares(e) {
    const mismos = EQUIPOS.filter(q => q.modelo === e.modelo), unico = mismos.length === 1;
    const grupo = unico ? equiposDe(e.tipo) : mismos, otros = grupo.filter(q => q !== e);
    const yo = indicadores([e], 0, S.dia), ref = indicadores(otros, 0, S.dia), desvios = [];
    if (yo.disponibilidad <= ref.disponibilidad - 1) desvios.push(`disponibilidad ${num(ref.disponibilidad - yo.disponibilidad, 1)} puntos bajo sus pares`);
    if (yo.porAnio >= ref.porAnio * 1.25) desvios.push(`${num(100 * (yo.porAnio / ref.porAnio - 1))} % más fallas por año`);
    if (yo.costoAnio >= ref.costoAnio * 1.25) desvios.push(`${num(100 * (yo.costoAnio / ref.costoAnio - 1))} % más costo de fallas`);
    const filas = [...grupo.map(q => ({ n: enlaceEquipo(q.id) + ` <span class="suave">${unico ? q.modelo : q.anio}</span>`, propio: q === e, ...indicadores([q], 0, S.dia) })),
      ...(otros.length > 1 ? [{ n: `<b>Los otros ${otros.length} en conjunto</b>`, ...ref }] : [])];
    const historia = S.dia < 180 ? " Hay menos de 6 meses de historia en esta fecha: comparar con cautela." : "";
    return caja("Comparación con sus pares", `<p>${desvios.length ? `<span class="pildora amarillo">Se desvía de su grupo</span> ${desvios.join(" · ")}`
      : `<span class="pildora normal">En línea con su grupo</span>`}</p>` + tabla([
        { t: "Equipo", f: f => f.n }, { t: "Disponibilidad", num: true, f: f => pct(f.disponibilidad) }, { t: "Fallas por año", num: true, f: f => num(f.porAnio, 1) },
        { t: "MTBF", num: true, f: f => f.mtbf ? num(f.mtbf) + " h" : "—" }, { t: "Costo de fallas por año", num: true, f: f => usdM(f.costoAnio, 2) },
      ], filas, { atributos: f => f.propio ? 'class="propio"' : "" }),
      `${unico ? `Es el único ${e.modelo} de la flota, por eso se compara con su tipo (${e.tipo}).` : `Modelo ${e.modelo}.`} Desde 01-01-2023 hasta la fecha de corte.${historia}`);
  },

  graficos() {
    const e = POR_ID[S.eq], desde = Math.max(0, S.dia - S.dias + 1);
    Object.keys(SENSORES).forEach(s => graficoSensor("g-" + s, s, e, desde, S.dia));
    $("f-equipo").onchange = ev => { S.eq = ev.target.value; actualizar(); };
    if (!this.enPeriodo.length) return;
    dibujar("g-mantenciones", [{
      x: this.enPeriodo.map(m => m[1]), y: this.enPeriodo.map(m => m[2]), mode: "markers", marker: { size: 13, symbol: "square", color: C.linea },
      text: this.enPeriodo.map(m => usd(m[3])), hovertemplate: "%{y} · %{x|%d-%m-%Y} · %{text}<extra></extra>",
    }], {
      xaxis: { type: "date", tickformat: "%d-%m", nticks: 7, range: [isoDe(desde - 1), isoDe(S.dia + 1)] },
      yaxis: { type: "category", categoryarray: ["PM250", "PM1000", "Overhaul"], categoryorder: "array", range: [-.5, 2.5], ticksuffix: "  " },
    }, 170);
  },
};
