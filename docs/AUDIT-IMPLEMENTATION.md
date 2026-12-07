# Auditoría aplicada: alcance y comprobación

7 de diciembre de 2026. GitHub Pages sigue ejecutando HTML/CSS/ES modules sin compilación. Este documento distingue funciones implementadas de evidencia que todavía no existe.

| Área | Resultado implementado | Comprobación |
| --- | --- | --- |
| Pronóstico | Vickers una/dos marcas y km reales; Valencia con medio previo; selección automática y manual. Daniels/Riegel pasan a equivalencias de comparación. | Fórmulas contra suplemento, evaluación retrospectiva de 156 corredores y protocolo reproducible. |
| Incertidumbre | Referencias empíricas de errores, con n, fuente y límites de distancia/tiempo/volumen. | Datos individuales reservados: 310 para Vickers1, 156 para Vickers2, 124 para transferencia de Valencia. No cobertura individual prospectiva. |
| Series | Intensidad, límites y ritmo compartidos entre plan, tablas y ejemplos API. CV y Hansons específico no reciben techo universal de cinco minutos. | Regresiones para siete métodos y fases inicial/específica/activación; tabla1600m coincide con sesión Hansons. |
| Preparación | Progresión/descarga/taper existentes conservados; warm-up≥10min y cooldown≥5min como reglas de producto; redistribución sin sumar volumen. | 56 combinaciones método/distancia/días revisadas en regresión de mínimos y totales. |
| Condición vs objetivo | Marca real visible; sin ella, simulación explícita. Km actuales separados de referencia del autor. | Cambiar meta conserva intensidades si la marca es la misma. McMillan sin marca no aumenta km por una meta más rápida. |
| Ritmo específico de maratón | Con marca real y km reales, referencia conservadora Vickers/VDOT; no cambia I/R/easy. | Caso10K50 y50km: MP≈5:49/km; Hansons específico≈5:43/km. Adaptación propia, no fórmula Hansons oficial. |
| Registro | Sesión planeada, realizada, fecha, esfuerzo, notas; cambio de meta conserva archivo histórico. | Guardado, recarga y cambio de objetivo comprobados en navegador. |
| Progreso | Km/tiempo realizados, comparación con planeado y volumen semanal. Minutos×RPE descriptivos. | No se presenta como riesgo de lesión, diagnóstico o preparación acreditada. |
| Respaldo | JSON con categorías propias; validación completa, fusión del registro y recuperación ante fallos de escritura. | Exportación/importación en navegador y pruebas de datos inválidos/cuota. |
| Exportación | CSV por sesión/tramo; ICS con lunes elegido y09:00local; impresión del plan completo para guardar PDF. | CSV247filas/20columnas eICS60eventos para12×5 comprobados en un caso. Impresión implementada; no se generó unPDF en laQA. |
| Temporizador | Calentamiento, repeticiones, recuperaciones y enfriamiento; iniciar/pausar/saltar/reiniciar. | Reloj sin deriva con pruebas y adaptación de diálogo comprobada en navegador. No marca la sesión como completada. |
| Tests de campo | Cooper real12min y CS con tres esfuerzos. | Unidades y ecuaciones comprobadas; sin convertir SEE a margen ni inventar coeficientes CS→maratón. |
| Altimetría | Dos GPX locales, D+/D−, perfiles y escenario energético Minetti. | GPX sintético5km con subidas/bajadas≈97m; origen10km llano; faltantes, pendientes fuertes yXML inválido cubiertos. No se suben ni guardan rutas. |
| Sin conexión | Manifest, iconos, service worker y caché con rutas relativas. | Se detuvo el servidor local, se recargó la aplicación y se recalculó10K45 sin servidor. Enlaces científicos requieren red. |
| Accesibilidad | Etiquetas, tabs por teclado, estados y errores, diálogo nativo, foco y reducción de movimiento. | Revisión de navegador y ancho320px sin desbordamiento global. No auditoría WCAG completa ni prueba específica enSafari/lector de pantalla. |

## Qué significa mejorar el predictor

La política automática de Ritmo, con sus guardas y elección de una o dos marcas, produjo MAE10.30min y sesgo−0.77min en los mismos156 corredores ajustados. Los modelos anteriores dieron MAE15.98/15.28/12.61min paraDaniels/Riegel/Cameron. Es una evaluación retrospectiva, no promesa individual ni estudio nuevo prospectivo.

La reproducción completa está en `scripts/extract-vickers.py` y `scripts/audit-predictions.mjs`. Las pruebas de datos publicados y las pruebas sintéticas están diferenciadas. [Evidencia y limitaciones](./FORECAST-VALIDATION.md).

## Límites mantenidos deliberadamente

No se afirma haber reproducido siete planes oficiales completos: el calendario cinco/seis días y parte de la progresión son adaptaciones aceptadas. No hay nueva evidencia externa que valide cobertura individual de los rangos, eficacia de cada plan adaptado o tiempos sobreGPX. No se inventa una regresión de maratón desdeCS. No se aumenta la velocidad automáticamente al completar sesiones o por registrar esfuerzo alto. Una carrera completada puede actualizar los ritmos mediante acción explícita.

PWA eICS permiten uso local y llevar sesiones al calendario; recordatorios dependen de ese calendario/navegador. No hay servicio de notificaciones, cuenta, nube o sincronización. El respaldo permite trasladar datos manualmente. Cooper, GPX y CS son herramientas separadas, con sus requisitos y límites visibles.
