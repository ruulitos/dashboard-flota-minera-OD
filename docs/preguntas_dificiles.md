# Cinco preguntas difíciles y cómo responderlas con el tablero

## 1. “Los datos son sintéticos. ¿Qué demuestra esto entonces?”

**Respuesta corta:** demuestra que el método funciona y se puede verificar, no que una faena vaya a ahorrar esa cifra.

- Lo que sí se prueba: con una base diaria se puede calcular el semáforo, priorizar equipos y comprobar las alertas contra lo que pasó después. Con datos reales se ejecuta el mismo cálculo.
- Lo que no se prueba: el tamaño del ahorro ni que el 62 % se repita en terreno. Una base generada tiene patrones más regulares.
- **Muestra:** Acerca → “Limitaciones que hay que decir”.

## 2. “38 % de falsas alarmas. ¿No terminarán ignorando el tablero?”

**Respuesta corta:** son 2,2 alertas por día en 38 equipos, y están ordenadas por riesgo.

- Una alerta pide una inspección, no detener el equipo.
- La alerta acierta 62,2 %, contra 10,1 % de un día cualquiera y 6,8 % de un día sin alerta.
- Exigir dos días seguidos sube el acierto a 66,9 %, pero la cobertura baja de 53,5 % a 36,5 %, bajo la meta de 45 %. Por eso los días seguidos sirven para **ordenar**, no para esconder alertas.
- **Muestra:** Backtest → cambia “Días seguidos en alerta” de 1 a 2 y mira cómo se mueve el punto.

## 3. “¿Y la mitad de las fallas que no avisaron?”

**Respuesta corta:** el tablero no las ve, y lo decimos en la página de Alertas. Las rondas e inspecciones se mantienen.

- El 50,5 % de las fallas no mostró señal en los tres sensores.
- El ahorro se calcula solo sobre las que sí avisaron: USD 72,1 M de los USD 129,1 M.
- Para subir la cobertura harían falta más sensores (HU13). El modelo de probabilidad también ayuda: en 2025 pasó de 51,6 % a 62,7 % con el mismo número de alertas, aunque esa ventaja está inflada por los datos sintéticos.
- **Muestra:** Alertas → “Lo que no ve el tablero”, y luego Modelo.

## 4. “¿De dónde salen los 4,8 millones? ¿Cumplen los OKR?”

**Respuesta corta:** es una multiplicación con un supuesto a la vista, y no alcanza para todos los OKR.

- USD 72,1 M en fallas con señal ÷ 3 años × 20 % evitado = USD 4,8 M al año. El 20 % es un supuesto nuestro; el control deslizante permite usar otro.
- No descuenta lo que cuesta inspeccionar ni implementar la solución.
- Con 20 % se llegaría a las metas de costo (KR1.1 y KR1.2), pero **no** a las de disponibilidad (94,7 % contra 94,9 %) ni de horas detenidas (10.479 contra 9.900). Con 30 % las horas bajan a unas 9.905: todavía quedan apenas sobre la meta.
- **Muestra:** Costos → simulador; luego OKR y BSC → cambia 20 % por 30 %.

## 5. “¿Por qué reglas simples y no inteligencia artificial desde el principio?”

**Respuesta corta:** la regla ya cumple las metas y cualquiera puede explicarla. El modelo está probado y queda como siguiente paso.

- La regla da 62,2 % de precisión y 53,5 % de cobertura, sobre las metas de 60 % y 45 %.
- Entrenamos el modelo con 2023–2024 y lo evaluamos en 2025, que no había visto. Con el mismo número de alertas subió la precisión de 61,2 % a 77,2 %.
- Parte de esa ventaja es que aprendió a omitir equipos que ya empezaron a fallar ese día. Contra una regla que hace lo mismo, la diferencia baja a 10,3 puntos.
- “PL-01 lleva 5 días sobre 4,4 mm/s” se puede revisar en terreno. “99 % de probabilidad” exige confiar en el modelo.
- **Muestra:** Modelo → recuadro superior y gráfico de precisión y cobertura.

---

## Otras tres, por si acaso

- **“¿Es tiempo real?”** No. Los datos son diarios y el tiempo se simula avanzando la fecha de corte. El tiempo real requiere sensores conectados (HU13), fuera de esta fase.
- **“La hoja Hallazgos dice que los equipos viejos fallan 2,3 veces más. ¿Por qué ustedes dicen 1,4?”** Porque esa hoja mezcla dos formas de medir la edad. Con una sola, son 11,1 fallas por equipo-año hasta los 3 años y 15,1 desde los 7. Está explicado en Análisis.
- **“¿Quién definió los umbrales?”** Los inferimos de la base. En una faena hay que reemplazarlos por los del fabricante; están juntos en un solo archivo, `src/config.py`.
