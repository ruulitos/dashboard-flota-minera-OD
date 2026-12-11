// Página 10 · Acerca del prototipo.
PAGINAS.acerca = {
  menu: "Acerca", titulo: "Acerca del prototipo",

  html() {
    const formulas = [
      ["Disponibilidad mecánica", "Σ horas disponibles ÷ Σ horas nominales × 100"], ["Utilización", "Σ horas efectivas ÷ Σ horas disponibles × 100"],
      ["UEBD", "Σ horas efectivas ÷ Σ horas nominales × 100"], ["MTBF", "Σ horas disponibles ÷ n.º de fallas"], ["MTTR", "Σ horas fuera de servicio no programado ÷ n.º de fallas"],
      ["Costo de una falla", "repuestos + mano de obra + sobrecosto por urgencia + producción perdida"], ["Días en alerta", "días seguidos con el semáforo de sensores en amarillo o rojo; vuelve a 0 con un día normal"],
    ];
    const lista = items => `<ul style="margin:0;padding-left:20px">${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
    return encabezado("Acerca del prototipo", "Balanced Scorecard digitalizado para mantenimiento minero")
      + `<div class="rejilla r3">
        ${caja("1. Resumen", "<p>Al iniciar el turno, mira las cinco tarjetas y la lista de equipos que requieren atención.</p><a href='#resumen'>Ir a Resumen</a>")}
        ${caja("2. Alertas", "<p>Revisa el orden de prioridad. Mientras más días seguidos en alerta, más probable es la falla.</p><a href='#alertas'>Ir a Alertas</a>")}
        ${caja("3. Detalle", "<p>Haz clic en el equipo. Mira cómo se movió el sensor y su historial antes de decidir la intervención.</p><a href='#detalle'>Ir a Detalle</a>")}
      </div>
      <div class="rejilla r2">
        ${caja("Qué problema resuelve", `<p>El equipo de mantenimiento se entera de las fallas cuando el operador llama por radio: 3,0 horas en promedio y 3,7 de noche. Pero el 49,5 % de las fallas mostró antes una señal en los sensores. La máquina avisa y la señal no llega a tiempo a quien decide.</p>${
          lista(["<b>Supervisor de turno:</b> ¿cómo parte mi turno y qué equipo necesita atención ahora?", "<b>Planificador:</b> ¿qué equipo entra a la próxima ventana de taller?", "<b>Jefe de mantenimiento:</b> ¿la flota mejora o empeora y cuánto cuestan las fallas?"])}`)}
        ${caja("Limitaciones que hay que decir", lista(["La base es <b>sintética</b> (semilla 42), no de una faena real.", "Los datos son <b>diarios</b>: el “tiempo real” se simula con una fecha de corte que avanza día a día.",
          "Los umbrales de los sensores se <b>infirieron de la base</b>, no vienen del fabricante.", "El tiempo de detección con monitoreo (0,23 h) es un <b>supuesto</b> del modelo, no una medición.", "El ahorro es un <b>escenario</b>: depende de que las alertas se conviertan en intervenciones."]))}
      </div>
      <div class="rejilla r2">
        ${caja("Cómo se calculan los indicadores", tabla([{ t: "Indicador", f: f => `<b>${f[0]}</b>` }, { t: "Fórmula", f: f => f[1] }], formulas), "Los porcentajes siempre son cociente de sumas, nunca promedio de porcentajes.")}
        ${caja("Reglas del semáforo y del backtest", `<p><b>Estado del equipo:</b> en falla, luego rojo, luego amarillo, luego normal. “En falla” es un día con estado “Falla no programada” (más de 12 horas detenido). Una falla más corta deja al equipo operativo con detención: conserva el color de sus sensores y lleva la marca <span class="inicio">Inició falla hoy</span>.</p>
          <p><b>Precisión:</b> de los días-equipo en alerta, sin contar días en falla, % en que el mismo equipo inicia una falla en los 3 días siguientes.</p>
          <p><b>Cobertura:</b> de los días en que empieza una falla, % con alerta en alguno de los 3 días anteriores.</p>
          <p><b>Sensores:</b> los 557 días con el motor detenido se excluyen de los gráficos y máximos, no de las horas.</p><p><a href="#alertas">Ver tabla de umbrales</a></p>`)}
      </div>
      <div class="rejilla r2">
        ${caja("Validación de la base", lista(FLOTA.controles.map(c => `${c.ok ? "✔" : "✘"} ${c.control}`)))}
        ${caja("Fuera del alcance de esta fase", lista(["HU13: datos de sensores (IoT) en vivo", "HU14: notificaciones automáticas", "HU15: integración con el sistema de mantenimiento (CMMS)", "HU16: versión móvil"]))}
      </div>
      ${caja("Guía de uso", `<p>Explica cómo se hizo el tablero, cómo se usa cada página con capturas numeradas, el guion de la demostración y las preguntas difíciles.</p>
        <p><a class="boton-guia" style="display:inline-block" href="guia/index.html" target="_blank" rel="noopener">📘 Abrir la guía</a> <a class="boton-guia" style="display:inline-block" href="guia/Guia_dashboard_flota.pdf" download>Descargar la guía en PDF</a></p>`)}
      ${caja("Créditos", "<p>Grupo 8: Sebastián Bugueño Rodríguez, Natalia Fredes Rivera, Mariaignacia Malebrán Cortés, Carlos Peña Jara y Diego Rojas Carvajal.</p><p class='suave'>Organización Digital, Universidad Católica del Norte, sede Coquimbo. Docente: Miguel Rojas Castillo.<br>Cálculos en Python (Pandas y Scikit-learn), gráficos con Plotly, tablero en HTML.</p>")}`;
  },
};
