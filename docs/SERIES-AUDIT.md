# Auditoría del motor de prescripción de series

Fecha: 7 de diciembre de 2026. Estado inicial: commit `424c2bb`.

## Diagnóstico previo a los cambios

El motor distingue velocidades de repetición, intervalo, umbral, CV y competición. Para una misma marca, 1.000 m al umbral y 1.000 m de potencia aeróbica no reciben el mismo ritmo. La conversión `segundos/km × kilómetros` es correcta. El defecto principal de presentación consiste en ofrecer conversiones de 600–2.000 m como si fueran sesiones intercambiables, incluso cuando una fila excede la duración admisible.

También existen defectos del motor: recuperaciones genéricas calculadas con un factor 0,65 sin fuente identificada; presupuestos de trabajo del 12%, 18%, 20% y 25% atribuidos implícitamente a algunos métodos sin verificación; ausencia de un contrato que identifique el trabajo acumulado, las pausas totales, la relación trabajo/recuperación y la procedencia de cada límite. La activación final puede confundirse con un intervalo de desarrollo aunque su duración sea menor. La tabla no diferencia una opción válida por duración de una sesión efectivamente programada.

La capacidad se estima con una marca y se limita la carga con kilómetros disponibles. Sin marca real solo hay simulación. No se conocen VO₂máx medido, umbral medido, experiencia específica con intervalos, fatiga diaria ni historial de lesiones. No corresponde afirmar individualización clínica ni eficacia prospectivamente validada.

## Evidencia consultada y alcance

| Referencia | Qué aporta | Qué no permite concluir |
| --- | --- | --- |
| [Buchheit y Laursen, 2013, parte I; PMID 23539308](https://pubmed.ncbi.nlm.nih.gov/23539308/) | Evaluar conjuntamente intensidad, duración, recuperación, repeticiones y bloques; la distancia no define sola el estímulo. | Una fórmula universal para obtener sesiones óptimas desde una marca. |
| [Parte II; PMID 23832851](https://pubmed.ncbi.nlm.nih.gov/23832851/) | Diferenciar demanda cardiopulmonar, anaeróbica y neuromuscular; considerar la sesión dentro de la semana. Texto completo consultado en el [sitio del autor](https://martin-buchheit.net/wp-content/uploads/2018/01/buchheit-laursen-hit-solutions-to-the-programming-puzzle-part-ii.pdf). | Equiparar todos los intervalos breves con esprints o trasladar protocolos de otros deportes sin adaptación. |
| [Kenneally et al., PMID 29182410](https://pubmed.ncbi.nlm.nih.gov/29182410/) | Revisión de 16 estudios; distribución de intensidad y periodización deben evaluarse a escala del programa. | Porcentajes semanales óptimos individuales ni acelerar por número de semana. |
| [Casado et al., PMID 35418513](https://pubmed.ncbi.nlm.nih.gov/35418513/) | Revisión de 10 artículos de corredores muy entrenados/élite; alternancia de días exigentes y suaves y cambios de énfasis. | Aplicar volúmenes de élite a recreativos o certificar nuestras plantillas. |
| [Daniels, definiciones del autor](https://vdoto2.com/learn-more/training-definitions) | Límites explícitos de duración, trabajo acumulado y recuperación para R/I/T; intensidad determinada por condición actual. | Que todo método use esos mismos límites como regla original propia. |
| [Billat et al., PMID 10638376](https://pubmed.ncbi.nlm.nih.gov/10638376/) | En ocho corredores, protocolo 30 s/30 s con velocidades determinadas mediante pruebas. Demuestra que intervalos muy breves pueden ser aeróbicos. | Prescribir 30/30 al máximo ni deducir vVO₂máx medida de una marca. No se añade ese protocolo automáticamente a los siete autores. |
| [Estudio en recreativos, PMID 39935030](https://pubmed.ncbi.nlm.nih.gov/39935030/) | 28 participantes, seis semanas; prescripción basada en ritmo de carrera como alternativa práctica. | Que una marca sustituya toda valoración individual o valide este generador. |

Los dos PMID que no devolvieron página legible se contrastaron con el XML de NCBI E-utilities. No se sustituyeron por resúmenes de blogs. Las revisiones son evidencia de principios; no son tablas patentadas ni una fórmula de entrenamiento individual óptimo.

## Propuesta de corrección

1. Centralizar política de carga y recuperación por estímulo. Conservar reglas verificadas de cada autor. Cuando falta una regla verificada, usar un límite conservador identificado de la app, basado en las definiciones de Daniels; nunca atribuirlo al otro entrenador.
2. Eliminar el factor genérico 0,65 y los porcentajes específicos sin fuente. Los porcentajes de carga conservados deben tener referencia y alcance explícitos. No modificar las ecuaciones de ritmos para fabricar diferencias por metros.
3. Registrar para cada sesión intensidad, formato, fase, marca/base utilizada, duración por repetición, repeticiones, kilómetros y minutos de trabajo, pausa entre tramos, pausas totales, ritmo aproximado de recuperación y relación trabajo/descanso.
4. Validar las sesiones después de ajustar distancias y repeticiones. No recomendar 2.000 m de potencia aeróbica si cada tramo supera cinco minutos. La activación final debe identificarse como tal, sin afirmar que acumula el estímulo de una sesión completa de desarrollo.
5. Presentar primero la sesión de la semana. Mostrar las conversiones aparte, por estímulo, excluyendo distancias incompatibles con su duración. Diferenciar rapidez, intervalos y umbral/específico, sin inventar un ritmo por distancia.
6. Conservar el ritmo si no cambia la capacidad acreditada ni el estímulo. Cambiarlo al actualizar la marca o al pasar a otra intensidad/fase documentada. La progresión de repeticiones o duración no demuestra por sí sola que proceda acelerar. Las reglas actuales de volumen y calendario siguen siendo adaptaciones del producto, no resultados científicos individualizados.

## Matriz de prescripción

| Tipo | Intensidad y propósito | Duración/formato | Recuperación | Límite de trabajo y procedencia |
| --- | --- | --- | --- | --- |
| Rapidez / repeticiones | Referencia próxima a esfuerzo 1.500 m/milla; técnica y economía, sin esprint máximo | Hasta 2 min por tramo en el marco R utilizado | Recuperación amplia; McMillan 2–5 veces el trabajo, elección operativa 3; adaptación Daniels 2 y ampliar si falta recuperación | Menor de 5% semanal y 5 millas, Daniels. |
| Intervalos aeróbicos cortos o largos | Mismo estímulo aeróbico intenso; metros y duración identifican el formato, no una nueva zona | Marco I de 1–5 min. Las conversiones fuera del límite no se prescriben. Intervalos de menos de 1 min en activación no se presentan como desarrollo completo | Por defecto igual duración que el trabajo, extremo explícito de la guía Daniels; reglas verificadas del método prevalecen | Menor de 8% semanal y 10 km, Daniels; guardia conservadora prestada para otros autores, declarada como adaptación. |
| Umbral fraccionado | Esfuerzo estable aproximadamente de carrera de una hora; Pfitzinger 45–60 min | Bloques sostenidos; misma distancia más lenta que I. No son esprints | Pausa breve; la duración concreta del generador se declara adaptación | 10% semanal como guardia Daniels; techo de duración del producto. |
| Tempo continuo | Umbral o ritmo específico, según autor | Un bloque con calentamiento y enfriamiento | Ninguna pausa ficticia dentro del bloque | Guardia de umbral, o de ritmo de maratón para trabajo específico más lento. |
| CV | Esfuerzo de carrera de 30–35 min estimado, no velocidad crítica medida | Bloques 800/1.000/1.200 m adaptados; no techo I universal de 5 min | Ciclo documentado de 90/75/60 s | Guardia conservadora de carga identificada; no inventar un porcentaje oficial de Schwartz. |
| Específico de competición | Ritmo de competición estimado; Hansons tardío distingue fuerza específica de I | Bloques prolongados o continuo; fase explícita | Hansons específico: trote de 400 m en esta adaptación | Guardia de carga explícita, sin afirmar equivalencia con el programa oficial. |
| Activación de carrera | Recordatorio de intensidad conocida, volumen reducido | Tramos abreviados; no una sesión completa de VO₂máx | Pausas que permitan recuperar la técnica | Menor presupuesto; no acelerar por acercarse la carrera. |

«Corto/largo» en la interfaz describe metros/duración, no la taxonomía universal de HIIT: Buchheit distingue también intervalos muy breves, de menos de 45 s. No se incorpora automáticamente esprint máximo, bloques múltiples ni una intensidad supramáxima no respaldada por pruebas individuales.

## Validación requerida

Pruebas sintéticas de los siete métodos, 5K/10K/medio/maratón, cinco/seis días y preparaciones completas. Comprobar suma de segmentos, pausas N−1, límites de duración y carga, intensidad de recuperación, consistencia tabla/sesión, calentamiento/enfriamiento, fases, independencia de la meta cuando hay marca y estabilidad del ritmo con el mismo estímulo.

Las referencias numéricas oficiales V.O2 existentes son observaciones publicadas; los planes generados son escenarios sintéticos. Reproducir parámetros publicados o aprobar pruebas de software no demuestra mejora deportiva, seguridad individual ni validación prospectiva del motor.


## Implementación final: método propio Ritmo

Ritmo aparece primero y es la opción inicial en navegadores sin preferencias. Las elecciones guardadas de otros autores se conservan. Los autores no se califican de «malos»: lo que no estaba justificado eran algunas reglas de nuestra adaptación.

### Principios y decisiones concretas

- **Capacidad:** ritmos estimados desde la marca actual; meta sola = simulación. No se cambia la condición física por completar una serie.
- **Base semanal:** se usa el kilometraje habitual introducido. Si falta, se identifica la referencia provisional de la app. No existe una cifra óptima de PubMed deducible solo del tiempo deseado.
- **Distribución:** primero se construyen lunes/jueves con trabajo, todas las pausas y al menos 10/5 minutos de calentamiento/enfriamiento. Se reserva el largo y se reparten los kilómetros realmente restantes entre los dos rodajes de apoyo; con seis días, entre tres. No se utilizan los pesos de reparto de los otros siete enfoques.
- **Largo:** hasta 30% semanal y 150 minutos como guardia conservadora tomada de Daniels. Es una elección de Ritmo, no un resultado de PubMed ni un largo óptimo para todos. El límite puede producir un largo insuficiente para acreditar preparación específica de maratón; la app no certifica esa preparación. Falta información sobre tu largo habitual y tolerancia individual.
- **Intensidad de los medios:** cómoda, igual al rango suave en Ritmo. Entre calidad y largo se prioriza recuperar; «medio» indica extensión. El tiempo continuo y los kilómetros distinguen el largo del rodaje de apoyo.
- **Fases:** primeras dos semanas de técnica; después desarrollo aeróbico intenso; dos semanas específicas previas al taper. Es una selección operativa, no un calendario óptimo demostrado por un ensayo. Preparaciones comprimidas pueden no contener todas las fases.
- **Progresión:** se conserva la base, sin incrementos automáticos del 4/8/16%. En semanas de recuperación se quita una repetición cuando cabe sin eliminar la sesión. Cambiar la marca recalibra el ritmo; cambiar estímulo modifica la intensidad. No se fuerza velocidad semanal creciente.
- **Taper:** dos pasos exponenciales hasta el 50% del volumen de referencia, manteniendo intensidad y días. Se eligió un punto dentro de la reducción de 41–60% del metaanálisis de [Bosquet et al., 27 estudios, PMID 17762369](https://pubmed.ncbi.nlm.nih.gov/17762369/). Ese promedio no establece el taper ideal de cada usuario. Los kilómetros de competición se suman aparte al reemplazar el largo.
- **Carga:** R 5%, I/CV y específico de 5K/10K 8%, umbral/específico de medio 10%, práctica de maratón 20%, con límites absolutos publicados cuando corresponden. Son guardias tomadas de Daniels y declaradas como préstamo, no porcentajes oficiales de los demás entrenadores ni una ecuación universal de PubMed. Los techos operativos de 40/60 minutos pertenecen a la app. El presupuesto se vuelve a calcular si los límites de duración reducen el volumen real; contempla la sustitución del largo por carrera.
- **Recuperaciones:** se elimina 0,65 × trabajo. Intervalos: duración igual al trabajo, redondeada hacia arriba a 15 s; rapidez: dos veces y ampliar si falta recuperación; McMillan: tres/equal; Tinman: 90/75/60 s; Hansons específico: 400 m. Umbral fraccionado: 60 s como elección explícita. El trote usa una referencia más suave que el trabajo; no se exige perseguir ese ritmo para recuperar.
- **Historial:** nueva revisión de identidad del plan. Los registros antiguos permanecen guardados y no marcan automáticamente una sesión modificada como completada.

### Evidencia adicional de rodajes y distribución

[Muñoz et al., PMID 23752040](https://pubmed.ncbi.nlm.nih.gov/23752040/): 30 corredores recreativos, diez semanas; ambos grupos mejoraron 10K. La diferencia entre grupos del análisis principal no fue significativa. Orienta a combinar trabajo cómodo y exigente; no demuestra superioridad de nuestro programa ni exige copiar una cuota concreta.

[Prueba del habla, PMID 25010379](https://pubmed.ncbi.nlm.nih.gov/25010379/): hablar cómodamente aporta una comprobación práctica de intensidad durante rodajes. No mide el umbral individual ni sirve para pautar esprints.

[Doherty et al., PMID 31704026](https://pubmed.ncbi.nlm.nih.gov/31704026/): metarregresión de 85 estudios/137 cohortes, con asociaciones entre rendimiento de maratón, volumen, frecuencia y longitud del largo. Asociación no equivale a una dosis causal individual: no añadimos automáticamente 32 km ni más volumen por querer tres horas.

### Comprobación de la implementación

Resultados agregados en [prescription-validation.json](./prescription-validation.json). **192 planes sintéticos completos; 2.286 semanas; 4.572 sesiones de calidad**. Ocho métodos × cuatro distancias × cinco/seis días × tres marcas de 10K (40/50/60 minutos). Se comprobaron sumas, trabajo acumulado, pausas N−1, ritmo de recuperación, relación trabajo/pausa, límites por repetición, presupuesto del kilometraje real, cuatro distancias, fases y taper. La batería completa también conserva fronteras de volumen, calendarios, exportaciones, temporizador, almacenamiento y módulos nativos/offline.

Aparte, tres casos observados en la calculadora oficial V.O2 conservan el tiempo de 400 m de la sesión real dentro de un segundo redondeado. Son referencias numéricas de una calculadora, no resultados de un ensayo con deportistas. Las revisiones de PubMed aportan justificación fisiológica, no validación externa de este generador.

Ejemplo sintético: marca actual 10K en 50:00 y base 42 km. En la primera semana Ritmo programa rodajes medios de aproximadamente 7,95 km/51 min y largo de 12,6 km/81 min. Pueden compartir 6:25/km porque la dosis y el propósito difieren. El umbral usa 2 × 2 km y la rapidez 10 × 200 m; el volumen incluye todas las recuperaciones. No se ofrecen 4 × 2 km a intensidad I si cada tramo excede el límite de ese formato.


En la fase específica de 5K/10K del método Ritmo, el ritmo de competición sigue siendo distinto del ritmo I, pero la sesión adopta guardias conservadoras de intervalo: hasta cinco minutos por tramo y pausas de duración similar al trabajo. No hereda la pausa breve de umbral ni permite bloques rápidos largos únicamente porque se llamen «específicos». Es una decisión explícita de prescripción, sin añadir un nuevo porcentaje de velocidad.
