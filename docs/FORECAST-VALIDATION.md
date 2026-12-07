# Predicción de Ritmo: evidencia y límites

Revisión: 7 de diciembre de 2026. La aplicación sigue siendo HTML/CSS/JavaScript nativo, sin servidor ni compilación para GitHub Pages.

## Qué calcula cada herramienta

- **Ritmos de entrenamiento:** condición actual estimada con una marca real; sin marca, simulación explícita de la meta. Los siete enfoques siguen siendo adaptaciones documentadas, no planes oficiales.
- **Equivalencia:** resultado matemáticamente comparable en otra distancia. No acredita preparación para correrla.
- **Pronóstico de maratón:** Vickers con kilometraje realmente realizado; Valencia con medio maratón y sexo según el estudio. Los datos del predictor son independientes del plan.
- **Escenario de recorrido:** simulación energética por pendientes; no se presenta como pronóstico validado ni recibe un intervalo estadístico.

Daniels y Riegel 1.06 se retiraron del pronóstico principal de maratón. Se conservan para ritmos, referencias y comparación de equivalencias. El ajuste personal de dos puntos ya no se ofrece como pronóstico principal. Cameron permanece como equivalencia cuando faltan datos para los estudios.

## Fórmulas publicadas incorporadas

Vickers y Vertosick (2016), PMID 27570626, [artículo y suplementos](https://pmc.ncbi.nlm.nih.gov/articles/PMC5000509/). Con m en millas semanales, d en metros, t en segundos:

```text
vR = 42195 / [t1 × (42195/d1)^1.07]
v1 = .16018617 + .83076202×vR + .06423826×(m/10)
T1 = 42195/v1
k12 = ln(t2/t1)/ln(d2/d1)
kM = 1.4510756 − .23797948×k12 − .01410023×(m/10)
T2 = tLarga × (42195/dLarga)^kM
```

El kilometraje no se toma del plan futuro. La app limita el volumen al rango de la derivación de maratón: 10–120 millas/semana, 16.09344–193.12128 km. Rechaza resultados con maratón más rápido por kilómetro que la marca corta. Para utilizar dos marcas exige distancia relativa de al menos 1.25 y exponente entre 1 y 1.3: son guardas del producto, no límites fisiológicos publicados. Si la pareja no es compatible, Automático usa una marca y lo explica.

Valencia, PMID 41631237, [artículo](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1718298/full):

```text
T42(segundos) = −701.85 + 2.28×T21(segundos) + 329.59×I(varón)
```

Usa medio maratón independiente, seis semanas antes. Fue menos preciso que VDOT en categorías inferiores a tres horas. Su validación 80/20 es interna. No se aplican correcciones inventadas por edad, experiencia o antigüedad de la marca.

Cooper, PMID 32000136: `T21(min)=205.6272−0.0356×DCooper(m)`. [Artículo](https://pubmed.ncbi.nlm.nih.gov/32000136/). Requiere distancia real recorrida en doce minutos, no un 10K convertido. n=198, error estándar 5.19 min, validación interna PRESS. No se interpreta como margen individual. El límite de entrada de la app 1,000–5,000 m es propio; además se rechazan extrapolaciones que producirían resultados incompatibles con la velocidad del test o fuera de los 70–141 min de medio observados. No se afirma que esos sean los extremos observados de distancia Cooper.

Velocidad crítica, PMID 32472926: `D = D′ + CS×t`, regresión de distancia contra tiempo. [Artículo](https://pmc.ncbi.nlm.nih.gov/articles/PMC7664951/). La herramienta recibe tres mejores esfuerzos 400/800/5,000 m. No se publica un pronóstico CS→maratón: no localizamos coeficientes reutilizables. El 84.8% de CS del artículo es una media de cohorte y no se transforma en una fórmula individual.

## Evaluación con datos reales

Vickers publicó 2,303 corredores. `group=1/2` corresponde a derivación y `group=3` a validación. La comparación principal aplica `adjusted=1, group=3, cohort3=1`: 156 corredores con maratón y dos marcas inferiores distintas. Se usan tiempos ajustados de origen y destino, no tiempos sintéticos.

| Fórmula puntual | MAE min | Sesgo predicho−real min | RMSE min |
| --- | ---: | ---: | ---: |
| Daniels/Gilbert | 15.98 | −13.92 | 20.80 |
| Riegel 1.06 | 15.28 | −13.01 | 19.94 |
| Cameron | 12.61 | −8.98 | 17.47 |
| Vickers 1 publicado | 10.50 | −2.42 | 15.09 |
| Vickers 2 publicado | 10.04 | −0.16 | 14.43 |

Las fórmulas Vickers reproducen MSE 227.6/208.3 y las columnas predichas del Excel a menos de .000035 min. Esto reproduce su grupo reservado original, no constituye otra validación externa. La política de selección y las guardas añadidas por Ritmo no son el modelo sin restricciones de esta tabla.

El baseline Riegel 1.07 del artículo reproduce MSE 380.7 al utilizar marca previa bruta y maratón ajustado. Con ambos ajustados da 354.7. No confundimos ese preprocesamiento con nuestra comparación uniforme ni con la variante 1.06 de Ritmo.

En 5K/10K/medio, grupo reservado con fuentes distintas de objetivo y sin maratón: n=387/278/392. La fuente es la mayor distancia inferior disponible; sin inferior, la menor superior. MAE aproximado entre los tres modelos: 1.51–1.54 / 2.69–2.71 / 6.44–6.50 min. No justifica declarar ganador claro.

Valencia: evaluación de las fórmulas actuales en 8,261 registros originales, sin aplicar los filtros de la muestra final del artículo. HM independiente seis semanas antes. MAE Daniels/Riegel/Cameron: 14.79/14.29/12.58 min. No es la reproducción del split 80/20. Evaluación exploratoria de la ecuación Valencia en 124 corredores con HM del grupo reservado Vickers: MAE 10.66 min. No se reestimaron coeficientes.

## Referencias de rango

El archivo [forecast-validation.json](./forecast-validation.json) conserva n, protocolos, hashes, métricas y cuantiles. Se usa `resultado real / tiempo predicho`, percentiles 10/90 por interpolación tipo 7. Sus cuantiles y cobertura se estimaron en la misma muestra. **No son intervalos individuales con cobertura validada en nuevos corredores.**

Se muestran como «80% central observado en el estudio», sin centrar artificialmente alrededor del tiempo puntual. Se ocultan fuera de la distancia, tiempo de entrada o volumen representados, y para resultados registrados. Para Vickers 1 el rango utiliza todos los 310 casos reservados con una marca, y se limita al tiempo y volumen observados por distancia (10–103 millas globalmente). Vickers 2 conserva 156 casos y 12–100 millas. Solo 31 de los 310 y 13 de los 156 corredores declararon menos de 40 km/semana; se advierte su escasa representación. Los datos autodeclarados y el ajuste subjetivo de dificultad limitan su transferencia.

Un MAE pequeño, R² alto, diferencia entre fórmulas o SEE no se convierten en probabilidad individual. Las pruebas de software, los ejemplos calculados y las tablas oficiales no validan por sí solos el resultado real de una carrera.

## Altimetría

[Minetti 2002](https://doi.org/10.1152/japplphysiol.01177.2001) describe coste energético, no un pronóstico de carrera:

`Cr(g)=155.4g⁵−30.4g⁴−43.3g³+46.3g²+19.5g+3.6`, g decimal.

GPX local con distancia haversine, trkseg independientes, muestreo cercano a 30 m, mediana de tres puntos y umbral de desnivel de 3 m. Sin altura no se inventa D+/D−. Para simular se exigen pendientes ≤8%, lecturas separadas ≤500 m y factor energético 0.9–1.25: límites conservadores del producto, no garantías científicas. Superficie, técnica de descenso, viento, calor y altitud no están modelados. D+ total no determina un ajuste único. No se transportan los rangos estadísticos al escenario energético.

## Otros estudios revisados

- [PMID 31575820](https://pubmed.ncbi.nlm.nih.gov/31575820/): revisión de 36 estudios y 114 ecuaciones, heterogeneidad y falta de validación comparable.
- [PMID 28630571](https://pmc.ncbi.nlm.nih.gov/articles/PMC5465980/): hombres rápidos, 48 derivación y 30 validación; ecuación accesible exige seis pliegues. No se incorpora sin esos datos ni se extrapola a mujeres.
- [PMID 33024098](https://doi.org/10.1038/s41467-020-18737-6): modelo de potencia/resistencia con varias marcas. Candidato futuro; no se introduce otro ajuste de dos parámetros sin comparación justa y validación adicional.

El código previo MIT conserva su licencia. Datos Vickers: CC0 salvo indicación contraria; artículo CC BY 4.0. Valencia: dataset CC BY 4.0, [DOI 10.17632/fbtbc38fhr.1](https://data.mendeley.com/datasets/fbtbc38fhr/1). No se distribuyen nombres ni el dataset individual de Valencia en la app.

Los ejemplos `tests/forecast-published.json` son tres filas anonimizadas del suplemento Vickers. Verifican reproducción numérica, no una nueva medición de precisión sobre tres personas. El script `scripts/audit-predictions.mjs` permite repetir comparaciones con el JSON extraído del suplemento; nunca descarga ni envía datos desde el navegador.

## Revisión adicional de series y periodización

La revisión encontró y corrigió un límite universal incorrecto: cinco minutos corresponde al trabajo I de potencia aeróbica; no a toda repetición larga. Tinman CV admite ritmos por kilómetro superiores a cinco minutos en la presentación del autor. Hansons publica bloques de una a tres millas en su trabajo específico; recortarlos con el techo de I mezclaba estímulos. `work-profile.js` comparte ritmo, tipo, propósito, sensación y límite entre tablas y plan. Los ejemplos de 400 m de la API utilizan ahora esa misma intensidad, en lugar de R para todos los métodos.

Fuentes: [definiciones de Daniels](https://vdoto2.com/learn-more/training-definitions), [Tinman, presentación](https://cdn4.sportngin.com/attachments/document/0116/3775/CriticalVelocityPPT_.pdf), [Hansons strength, autor](https://lukehumphreyrunning.com/marathon-strength-workouts/). Se mantiene el presupuesto total de calidad y el calendario adaptado, no se copian programas completos. En fase específica Hansons se utilizan bloques métricos de 1600 m y recuperación de 400 m, ajustables a la base; la tabla sigue la semana seleccionada y distingue activación final.

Para maratón, con marca real y kilometraje realmente realizado, el ritmo específico puede usar Vickers como referencia conservadora propia de Ritmo; nunca acelera la equivalencia VDOT. No modifica las intensidades I/R/easy ni equivale a un protocolo Hansons oficial: el original prescribe GoalMP. Sin datos aplicables, se explica la equivalencia alternativa. Warm-up mínimo de diez minutos y cooldown de cinco son reglas del producto; se incluyen en totales y se redistribuyen kilómetros en semanas reducidas, sin sumar carga oculta. Las semanas progresan por trabajo y volumen, no por mejoras de condición inventadas.
