// Página 8 · Probabilidad de falla con Scikit-learn (HU11). El modelo se entrena en src/model.py.
PAGINAS.modelo = {
  menu: "Modelo", titulo: "Probabilidad de falla",

  html() {
    const m = ANALISIS.modelo, informe = m.comparacion["Regla del informe (amarillo o rojo)"], ajustada = m.comparacion["Regla ajustada (omite equipos que ya fallaron hoy)"];
    const entrenado = S.dia < diaDe("2025-01-01"), dif = (a, k) => num(a.modelo[k] - a.regla[k], 1);
    const filas = Object.entries(m.comparacion).map(([n, c]) => ({ n, ...c }));
    return encabezado("Probabilidad de falla en los próximos 3 días", `Modelo de Scikit-learn · ranking al ${fecha(isoDe(S.dia))}`)
      + aviso(`<b>El modelo le gana a la regla, pero la ventaja está inflada por los datos sintéticos.</b> Con el mismo número de alertas en 2025 logra ${dif(informe, "precision")} puntos más de precisión y ${dif(informe, "cobertura")} más de cobertura que la regla del informe.
        Gran parte se debe a que aprende a ignorar equipos que ya fallaron ese día: contra una regla que también los omite, la ventaja baja a ${dif(ajustada, "precision")} y ${dif(ajustada, "cobertura")} puntos. Para la defensa, la regla del semáforo sigue siendo la base: se explica sola y ya cumple las metas.`)
      + `<div class="rejilla r2">
        ${caja(`Equipos con mayor probabilidad · ${nombreGrupo()}`, lienzo("g-ranking"), entrenado ? "<b>Atención:</b> esta fecha es parte del período de entrenamiento (2023–2024), por lo que las probabilidades se ven mejores de lo que serían." : "2025 es el año de evaluación: el modelo no vio estos datos al entrenar.")}
        ${caja("Precisión y cobertura en 2025", lienzo("g-curva"), "Cada punto de la curva es un umbral de probabilidad distinto. Los rombos son reglas del semáforo.")}
      </div>
      <div class="rejilla r32">
        ${caja("Modelo y regla con el mismo número de alertas, 2025", tabla([
          { t: "Regla", clase: "ancha", f: f => f.n }, { t: "Alertas por día", num: true, f: f => num(f.regla.alertas_dia, 1) },
          { t: "Precisión:<br>regla → modelo", num: true, f: f => `${pct(f.regla.precision)} → <b>${pct(f.modelo.precision)}</b>` },
          { t: "Cobertura:<br>regla → modelo", num: true, f: f => `${pct(f.regla.cobertura)} → <b>${pct(f.modelo.cobertura)}</b>` },
        ], filas) + `<h3>Cómo se entrenó</h3><p class="chico">HistGradientBoostingClassifier con clases balanceadas. Entrena con ${num(m.n_entrena)} días-equipo de 2023–2024 y evalúa con ${num(m.n_prueba)} de 2025, sin los días en falla.
          Usa solo información disponible hasta el día de la predicción. Se quitaron los últimos 3 días de cada período porque su resultado pertenece al siguiente. Precisión promedio: ${num(m.ap_modelo, 2)} frente a ${num(m.ap_azar, 2)} del azar.</p>
          <p class="chico">La “probabilidad” sirve para <b>ordenar</b> equipos. Al balancear las clases los valores quedan más altos que la frecuencia real de falla.</p>`)}
        ${caja("Variables más importantes", lienzo("g-importancia"), "Cuánto empeora el modelo en 2025 si se desordena cada variable.")}
      </div>`;
  },

  graficos() {
    const m = ANALISIS.modelo;
    const ranking = listaEquipos().map(e => ({ e, p: D.prob[pos(e, S.dia)] })).filter(x => x.p !== null).sort((a, b) => b.p - a.p).slice(0, 12);
    if (ranking.length) barrasH("g-ranking", ranking.map(x => ({ n: x.e.id, v: x.p / 10, t: `${num(x.p / 10)} % · ${NOMBRE_ESTADO[estadoDe(x.e, S.dia)].toLowerCase()}`, color: C[estadoDe(x.e, S.dia)] })), { alto: 400 });
    else $("g-ranking").innerHTML = vacio("No hay equipos operando para esta selección.");
    const reglas = Object.entries(m.comparacion), cortos = ["informe", "2 días seguidos", "ajustada"];
    dibujar("g-curva", [
      { name: "Modelo", x: m.curva.map(p => p.cobertura), y: m.curva.map(p => p.precision), customdata: m.curva.map(p => p.alertas_dia), mode: "lines+markers", line: { color: C.linea, width: 2 }, marker: { size: 5 },
        hovertemplate: "cobertura %{x:.1f} % · precisión %{y:.1f} %<br>%{customdata:.1f} alertas por día<extra>Modelo</extra>" },
      { name: "Reglas del semáforo", x: reglas.map(r => r[1].regla.cobertura), y: reglas.map(r => r[1].regla.precision), text: cortos, textposition: "bottom center", mode: "markers+text", customdata: reglas.map(r => r[0]),
        marker: { symbol: "diamond", size: 12, color: TEXTO }, hovertemplate: "%{customdata}<br>cobertura %{x:.1f} % · precisión %{y:.1f} %<extra></extra>" },
    ], { showlegend: true, xaxis: { title: { text: "Cobertura (%)", font: { size: 12 } }, range: [0, 100] }, yaxis: { title: { text: "Precisión (%)", font: { size: 12 } }, range: [0, 104] } }, 400);
    barrasH("g-importancia", m.importancia.slice(0, 8).map(([n, v]) => ({ n, v, t: num(v, 3) })), { alto: 300 });
  },
};
