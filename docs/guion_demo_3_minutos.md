# Guion de la demostración (3 minutos)

**Antes de empezar:** abre el tablero en Resumen con fecha 07-02-2025 (es la fecha con que parte). Deja abierta también la copia local, por si falla internet.

| Tiempo | Qué haces | Qué dices |
|---|---|---|
| 0:00–0:30 | **Resumen**. Señala las tarjetas y el gráfico de estados. | “Estamos al 7 de febrero de 2025. De 38 equipos, 29 están normales, 6 en amarillo, 2 en rojo y 1 detenido. La disponibilidad del día es 91,7 %, bajo la meta de 94 %. Quien supervisa el turno ya sabe dónde mirar.” |
| 0:30–0:55 | Menú **Alertas**. Señala la columna “Días seguidos”. | “Las dos perforadoras en rojo empezaron a fallar hoy mismo: ahí ya llegamos tarde. Donde todavía se puede actuar es en los amarillos. El primero es PL-01, una pala con 5 días seguidos en alerta.” |
| 0:55–1:20 | Clic en **PL-01**. Señala el gráfico de vibración. | “La vibración cruzó el umbral de 4,4 el 3 de febrero, subió hasta 5,88 y hoy marca 5,54. El tablero sugiere inspeccionar los rodamientos en la próxima ventana. Todavía no hay falla.” |
| 1:20–1:45 | Clic en **Día siguiente ▶**. Señala el aviso amarillo. | “8 de febrero: empieza una falla de frenos y suspensión. 8 horas detenida y 70.683 dólares. La alerta había avisado 5 días antes.” |
| 1:45–2:00 | Sigue en Detalle. | “No fue el único. De los 8 equipos que estaban en alerta el día 7, cinco iniciaron una falla entre el 8 y el 11: PL-01, PL-05, AP-04, BD-03 y CX-12.” |
| 2:00–2:25 | Menú **Backtest**. Señala las dos primeras tarjetas. | “¿Fue suerte? Lo probamos con tres años. El 62 % de las alertas terminó en falla dentro de 3 días. En un día cualquiera esa probabilidad es 10 %. Si la alerta se repite dos días, sube a 67 %: por eso ordenamos por días seguidos.” |
| 2:25–2:40 | Menú **OKR y BSC**. | “Cobertura y precisión cumplen la meta con los datos. Lo financiero lo mostramos como escenario, porque depende de que mantenimiento actúe.” |
| 2:40–3:00 | Menú **Costos**. Baja al simulador. | “Si se evita el 20 % del costo de las fallas que avisaron, son 4,8 millones de dólares al año. Es un escenario con datos sintéticos, no una promesa. El tablero no repara equipos: hace que la señal llegue a tiempo a quien decide.” |

## Tres detalles que conviene tener claros

1. **El 8 de febrero PL-01 aparece en ROJO, no como “En falla”.** La falla duró 8 horas y “En falla” se reserva para los días con más de 12 horas detenido. El aviso “Hoy empezó una falla” lo explica. Di “empieza una falla”, no “pasa a estado En falla”.
2. **CX-12 falló al cuarto día.** Si te preguntan por la regla de 3 días, ese equipo cuenta como falsa alarma: son 4 aciertos de 8 ese día, no 5. CX-01 no falló, y PF-01 y PF-03 ya habían empezado su falla el día 7.
3. **No muestres el ahorro sin decir “escenario”.** Es la pregunta más probable.

## Si algo falla

- **Sin internet:** doble clic en `index.html`. Funciona igual.
- **Te perdiste:** menú Resumen y escribe 07-02-2025 en “Fecha de corte”.
- **Poco tiempo:** salta OKR y pasa de Backtest a Costos.
