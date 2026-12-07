# Segunda evaluación: marcas, modelos y volumen

Revisión del 7 de diciembre de 2026. Se conserva el calendario adaptado de cinco/seis días confirmado por el usuario. El sitio sigue siendo HTML/CSS/módulos JavaScript nativos para GitHub Pages, sin compilación.

## Cómo se elige el volumen inicial

Un objetivo de maratón de 3:00 equivale a 4:16/km. No determina por sí solo el volumen que una persona tolera. Los niveles expuestos son los del autor, sin crear una categoría universal basada en esa marca. Esta herramienta sigue orientada a quien ya entrena: los perfiles de iniciación desde cero quedan fuera de su calendario fijo de dos días de calidad.

| Referencia | Dato del autor | Decisión de la app |
| --- | --- | --- |
| McMillan L3 | 4–6 días; rodajes de 30–45 min; largo de 60–75 min | Usa el centro de esas duraciones y los días elegidos; convierte a km con los ritmos de resistencia estimados |
| McMillan L4 | 4–7 días; rodajes de 50–60 min; largo de al menos 90 min | Usa 55 min y 90 min. El largo es el mínimo publicado, no un máximo ni un ideal |
| McMillan L5 | 5–7 días; rodajes de 60–80 min; largo de al menos 120 min | Usa 70 min y 120 min; la etiqueta avisa de su alto volumen |
| Pfitzinger nivel 2 | Primera semana: medio 48–55 km; maratón 48–56 km | Selecciona 48 km |
| Pfitzinger nivel 3 | Primera semana: medio 68–77 km; maratón 74–84 km | Selecciona 68/74 km según distancia |
| Pfitzinger nivel 4 | Primera semana: medio 89–100 km; maratón 92–104 km | Selecciona 89/92 km según distancia |

Fuentes primarias: [niveles de McMillan](https://www.mcmillanrunning.com/selecting-the-right-mcmillan-training-plan/), [medio de Pfitzinger](https://www.pfitzingercoaching.com/halfmarathonplans), [maratón de Pfitzinger](https://www.pfitzingercoaching.com/marathonplans). Los niveles describen frecuencias originales diferentes: la interfaz declara su adaptación a cinco/seis días.

Ejemplo McMillan L3, cinco días, referencia de medio maratón 1:29: cuatro rodajes de 37.5 min más un largo de 67.5 min, a 5:15/km estimados, producen 41.4 km. L4 produce 59 km. Son conversiones propias de duraciones públicas, no cifras de kilómetros publicadas por McMillan ni resultados de su calculadora propietaria. Si hay una marca reciente de entrenamiento se usan sus ritmos; si no, son proyecciones de la meta. El reparto concreto de esa base entre sesiones sigue siendo una adaptación.

En McMillan, elegir seis días añade tiempo a esa referencia y modifica sus kilómetros; se indica junto al control. Dado un volumen fijo, el motor continúa redistribuyéndolo sin añadir kilómetros. Los demás métodos conservan sus referencias verificadas anteriores o el fallback general identificado como propio. No se inventa un kilometraje distinto por cada nombre de autor. El valor manual se conserva al alternar modos y perfiles.

## Modelos y código revisados

El predictor acepta una carrera de 3/5/10/15 km, medio, maratón o distancia exacta de 1.5 a 42.195 km. Sus datos siguen separados del entrenamiento.

| Modelo | Implementación y comprobación | Límite de lo que se afirma |
| --- | --- | --- |
| Daniels/Gilbert | Se conserva el motor MIT existente y sus pruebas de equivalencia | Aproximación fisiológica; no integración oficial V.O2 |
| Riegel 1.06 | Se conserva la variante de exponente fijo | No mide la resistencia individual |
| Cameron | Relación matemática en metros contrastada con `sportanalytics` y su fixture 5K 20:00 → 10K 2499.661372648436 s | Se verificó la implementación pública, no una nueva validación empírica ni un artículo original de Cameron |
| Personal con dos marcas | Ajusta el exponente de la misma familia de Riegel: log(T2/T1) / log(D2/D1) | No es otro autor. Requiere resultados recientes comparables. La app rechaza exponentes fuera de 1.00–1.30 como guardia de entrada propia |

La diferencia entre columnas no es un intervalo de confianza. El ajuste personal no cambia las otras tres estimaciones. Una segunda marca inválida deja utilizables los modelos fijos.

Código contrastado:

- [sportanalytics, `predict.rs`](https://github.com/GunnarKarlsson/sportanalytics/blob/dc82990ac14ee941b21e6a3ab16c22335a9986da/src/running/predict.rs): Cameron en metros, Riegel y fixture numérico. No se añade dependencia Rust.
- [time-to-run, catálogo Hansons](https://github.com/hoovercj/time-to-run/blob/0908252cb1fd4c97d0f74abd7270b3b8efa7c4f6/src/workouts/plans/half_hansons_advanced.ts): guarda entrenamientos estáticos con unidades y distancia total; no establece una fórmula propia de predicción o de volumen por nivel. No se copió su programa.
- [zoned, `paceEngine.ts`](https://github.com/alarboulletmarin/zoned/blob/22e4f9ba878ea6c229ebfd131ab03941740afaf1/src/lib/planGenerator/paceEngine.ts) y [`racePerformance.ts`](https://github.com/alarboulletmarin/zoned/blob/22e4f9ba878ea6c229ebfd131ab03941740afaf1/src/lib/racePerformance.ts): combina VMA con un índice de resistencia asignado por nivel. No se importaron esas asignaciones como si fueran mediciones del usuario.

El ajuste de dos marcas se apoya en la estimación de una ley de potencia con dos observaciones, descrita en [Drake, Finke y Ferguson](https://link.springer.com/article/10.1007/s00421-023-05274-5). El objetivo es hacer explícitos los supuestos, no presentar más columnas como prueba de mayor precisión.

## Pruebas

La ampliación tiene pruebas para distancia personalizada y límites, fixture independiente de Cameron, recuperación de ambas marcas al ajustar Riegel, separación del objetivo, migración del predictor v1 a v2, perfiles publicados y conversión de duraciones a kilómetros. Se probaron los 24 perfiles/días de McMillan y Pfitzinger para los ejemplos intermedios revisados. Los límites existentes siguen rechazando combinaciones que no caben; no se elevan silenciosamente kilómetros o duración para producir un plan.
