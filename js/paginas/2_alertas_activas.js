// Página 2 · Alertas activas (HU04, HU09): qué equipo entra primero a la próxima ventana de taller.
PAGINAS.alertas = {
  menu: "Alertas", titulo: "Alertas activas",

  html() {
    const todas = alertasActivas(equiposDe(S.tipo), S.dia), cuenta = k => todas.filter(x => x.estado === k).length;
    const filas = S.filtroAlertas === "todas" ? todas : todas.filter(x => x.estado === S.filtroAlertas);
    const filtros = opciones("filtroAlertas", [["todas", `Todas (${todas.length})`], ["rojo", `Rojas (${cuenta("rojo")})`],
      ["amarillo", `Amarillas (${cuenta("amarillo")})`], ["falla", `En falla (${cuenta("falla")})`]]);
    return encabezado("Alertas activas", `Corte: ${fecha(isoDe(S.dia))} · ${nombreGrupo()}`)
      + `<div class="controles">${filtros}</div>
      <div class="rejilla r21"><div>${caja("Prioridad de atención", this.tablaAlertas(filas),
        "Orden: en falla, rojo, amarillo y, dentro de cada grupo, más días seguidos en alerta. Las acciones son una sugerencia: validar con mantenimiento.")}</div>
      <div>${this.panel()}</div></div>`;
  },

  tablaAlertas(filas) {
    return tabla([
      { t: "Equipo", f: x => enlaceEquipo(x.e.id) },
      { t: "Tipo · modelo", f: x => `${x.e.tipo} · ${x.e.modelo}` },
      { t: "Estado", f: x => pildora(x.estado) + marcaInicio(x.inicia) },
      { t: "Sensor fuera de rango: valor (umbral)", f: x => x.sensores.map(s => `${s.nombre}<br>${valorUmbral(s)}`).join("<br>") || textoSensores(x, S.dia) },
      { t: "Días seguidos", num: true, f: x => diasTexto(x.dias) },
      { t: "Acción sugerida", clase: "accion", f: x => x.accion.replace("PRIORITARIO:", "<b>PRIORITARIO:</b>") },
    ], filas, { atributos: x => `data-eq="${x.e.id}"`, sinFilas: "No hay alertas de este tipo en esta fecha." });
  },

  panel() {
    const b1 = backtest("Todos", 1, 1, 3), b2 = backtest("Todos", 1, 2, 3);
    const sinSenal = 100 * FLOTA.fallas.filter(f => !f.av).length / FLOTA.fallas.length, u = CFG.umbrales;
    const filas = [["Vibración (mm/s)", "≥", u.vibracion], ["Presión aceite (bar)", "<", u.presion],
      ...CFG.tipos.map(t => [`Temp. ${t} (°C)`, "≥", u.temperatura[t]])];
    return caja("¿Cuánto confiar en una alerta?", `<p><b style="font-size:22px">${pct(b1.precision)}</b> de las alertas terminó en falla en los 3 días siguientes.</p>
        <p><b style="font-size:22px">${pct(b2.precision)}</b> si la alerta se repite 2 días seguidos.</p>
        <p class="chico suave">Por eso los días seguidos son el criterio principal de prioridad. <a href="#backtest">Ver cómo se midió</a></p>`)
      + `<div style="height:14px"></div>`
      + caja("Lo que no ve el tablero", `<p><b style="font-size:22px">${pct(sinSenal)}</b> de las fallas no mostró señal previa en los sensores.</p>
        <p class="chico suave">Un equipo en verde también puede fallar: las rondas e inspecciones se mantienen.</p>`)
      + `<div style="height:14px"></div>`
      + caja("Umbrales", tabla([{ t: "Sensor", f: f => f[0] }, { t: "Amarillo", num: true, f: f => `${f[1]} ${num(f[2].amarillo, 1)}` }, { t: "Rojo", num: true, f: f => `${f[1]} ${num(f[2].rojo, 1)}` }], filas),
        "Inferidos de la base, no del fabricante.");
  },
};
