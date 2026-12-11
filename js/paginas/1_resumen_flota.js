// Página 1 · Resumen de flota (HU01, HU02, HU03, HU05): cómo parte el turno en menos de 30 segundos.
PAGINAS.resumen = {
  menu: "Resumen", titulo: "Resumen de flota",

  html() {
    const iso = isoDe(S.dia), grupo = equiposDe(S.tipo), tipos = new Set(grupo.map(e => e.tipo)).size;
    const detalle = `Corte: ${diaSemana(iso)} ${fecha(iso)} · ${grupo.length} equipos · ${tipos === 1 ? "1 tipo" : tipos + " tipos"} · ${estacion(iso)}`;
    return encabezado("Resumen de flota", detalle)
      + `<div class="rejilla kpis">${this.tarjetas(grupo)}</div>
      <div class="rejilla r-turno">
        ${caja("Equipos que requieren atención", this.tablaAtencion(), "Haz clic en una fila para abrir su detalle.")}
        ${caja("Estado de los equipos", lienzo("g-estados") + this.fichas())}
      </div>
      ${caja("Disponibilidad semanal, últimas 12 semanas", lienzo("g-tendencia"), `Cada punto son 7 días y el último termina en la fecha de corte. ${S.tipo === "Todos" ? "Toda la flota" : S.tipo}.`)}`;
  },

  tarjetas(grupo) {
    const d = S.dia, disp = disponibilidad(grupo, d, d), anio = disponibilidad(grupo, inicioDeAnio(d), d);
    const efectivas = sumaCol("efectivas", grupo, d, d), nominales = horasNominales(grupo, d, d);
    const temp = grupo.map(e => lecturaSensor("temperatura", e, d)).map((x, i) => ({ ...x, e: grupo[i] }))
      .filter(x => x.valor !== null).sort((a, b) => b.valor - a.valor)[0];
    const combustible = grupo.map(e => ({ e, v: leer("combustible", e, d) })).sort((a, b) => a.v - b.v);
    const n = conteoEstados(grupo, d), activas = n.rojo + n.amarillo + n.falla, inician = fallasEntre(grupo, d, d).length;
    const peor = n.falla ? "falla" : n.rojo ? "rojo" : n.amarillo ? "amarillo" : "normal";
    return tarjeta("Disponibilidad mecánica del día", pct(disp), `Meta ≥ 94\u00a0%<br>En ${isoDe(d).slice(0, 4)}: ${pct(anio)}`, colorDisp(disp))
      + tarjeta("Horas efectivas del día", num(efectivas) + " h", `${pct(100 * efectivas / nominales)} de ${num(nominales)} h nominales`)
      + (temp ? tarjeta("Temperatura de motor máxima", num(temp.valor, 1) + " °C", `${enlaceEquipo(temp.e.id)} ${pildora(ESTADOS[temp.nivel])}`, ESTADOS[temp.nivel])
        : tarjeta("Temperatura de motor máxima", "—", "Sin motores en marcha"))
      + tarjeta("Combustible promedio", pct(suma(combustible, x => x.v) / grupo.length), `Mínimo: ${enlaceEquipo(combustible[0].e.id)} con ${pct(combustible[0].v)}`)
      + tarjeta("Alertas activas", activas, `${n.falla} en falla · ${n.rojo} rojas · ${n.amarillo} amar.<br>${inician === 1 ? "1 falla empezó" : inician + " fallas empezaron"} hoy`, peor);
  },

  tablaAtencion() {
    return tabla([
      { t: "Equipo", f: x => enlaceEquipo(x.e.id) },
      { t: "Tipo · modelo", f: x => `${x.e.tipo} · ${x.e.modelo}` },
      { t: "Estado", f: x => pildora(x.estado) + marcaInicio(x.inicia) },
      { t: "Sensor", f: x => textoSensores(x, S.dia) },
      { t: "Valor (umbral)", f: textoValores },
      { t: "Días en alerta", num: true, f: x => diasTexto(x.dias) },
    ], alertasActivas(equiposDe(S.tipo), S.dia), { atributos: x => `data-eq="${x.e.id}"`, sinFilas: "Ningún equipo requiere atención en esta fecha." });
  },

  // Una ficha por equipo, agrupadas por tipo
  fichas() {
    const visibles = listaEquipos();
    if (!visibles.length) return vacio("Ningún equipo con alerta en esta fecha.");
    return CFG.tipos.filter(t => visibles.some(e => e.tipo === t)).map(t => `<h3>${t}</h3><div class="fichas">${
      visibles.filter(e => e.tipo === t).map(e => {
        const estado = estadoDe(e, S.dia), inicia = fallaQueInicia(e, S.dia);
        const texto = `${e.id}: ${NOMBRE_ESTADO[estado]}${inicia ? " · inició falla hoy" : ""}`;
        return `<a class="ficha ${estado} ${inicia ? "con-inicio" : ""}" href="#detalle?eq=${e.id}" title="${texto}" aria-label="${texto}">${e.id}</a>`;
      }).join("")}</div>`).join("");
  },

  graficos() {
    const grupo = equiposDe(S.tipo), n = conteoEstados(grupo, S.dia);
    barrasH("g-estados", ESTADOS.map(k => ({ n: NOMBRE_ESTADO[k], v: n[k], t: String(n[k]), color: C[k] })), { alto: 130 });
    // Semanas de 7 días hacia atrás desde la fecha de corte; solo las que están completas en la base
    const fines = Array.from({ length: 12 }, (_, i) => S.dia - 7 * (11 - i)).filter(f => f >= 6);
    if (!fines.length) { $("g-tendencia").innerHTML = vacio("Todavía no hay una semana completa de historia en esta fecha."); return; }
    const y = fines.map(f => disponibilidad(grupo, f - 6, f)), piso = Math.min(86, Math.floor(Math.min(...y)) - 1);
    dibujar("g-tendencia", [{
      x: fines.map(isoDe), y, mode: "lines+markers+text", fill: "tozeroy", fillcolor: "rgba(46,134,171,.10)", line: { color: C.linea, width: 2 }, marker: { size: 8 },
      text: y.map((v, i) => i === y.length - 1 ? pct(v) : ""), textposition: "top center", cliponaxis: false,
      hovertemplate: "Semana al %{x|%d-%m-%Y}: %{y:.1f} %<extra></extra>",
    }], {
      ...conLineas(lineaH(94, C.normal, "meta 94 %", "left"), lineaH(88, C.rojo, "crítico 88 %", "left")),
      xaxis: { type: "date", tickvals: fines.map(isoDe), ticktext: fines.map(f => fecha(isoDe(f)).slice(0, 5)), showgrid: false, range: [isoDe(fines[0] - 4), isoDe(S.dia + 4)] },
      yaxis: { range: [piso, 101], ticksuffix: " %" },
    }, 250);
  },
};
