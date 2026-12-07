# Ritmo

Calculadora reactiva de ritmos y preparación hasta la carrera. HTML, CSS y JavaScript nativos: funciona en GitHub Pages sin instalar dependencias, compilar ni levantar un backend.

## GitHub Pages

Publica la rama `main`, carpeta `/`, en Settings → Pages → Deploy from a branch. La página empieza en `index.html`; `.nojekyll` y las rutas relativas permiten servirla en `/runningcallc/`. No necesita GitHub Actions ni comandos de build.

Edita `index.html`, `assets/` o `lib/training/*.js` y sube los cambios. El navegador carga los módulos directamente. No abras el HTML con `file://`: los módulos necesitan HTTP, como el que ofrece GitHub Pages.

## Uso

- Cambia distancia, tiempo o método y consulta los ritmos al momento. Ritmo, método propio informado por evidencia, aparece primero; conserva siete enfoques de entrenadores como adaptaciones.
- Cada método explica su base, cómo se estiman aquí los ritmos, para quién está pensado y por qué elegirlo, con enlace a la fuente del autor.
- Ajusta tiempo y ritmo/km con barras, teclado o botones −/+. Ambos controles permanecen sincronizados; las horas vacías cuentan como 0.
- Rodajes, rapidez, intervalos y umbral/específico tienen pestañas por estímulo. Primero aparece la sesión correspondiente a la semana: tramos, tiempo, pausas, calentamiento, enfriamiento y trabajo total.
- Las conversiones por distancia están separadas de la prescripción; las filas incompatibles con la duración del estímulo quedan fuera de la tabla. No se inventa un ritmo distinto para cada distancia.
- Los rodajes muestran los kilómetros y minutos del plan real, sin ejemplos fijos de 8 o 12 km. La duración y el propósito distinguen el medio del largo aunque compartan ritmo.
- La referencia calculada destaca el centro del rango original; no se presenta como un ritmo ideal del entrenador.
- Mi plan tiene pestañas Semana 1…X. Solo muestra la semana elegida, sin fechas actuales.
- Duración editable según método y distancia. Cuando la fuente permite verificarla se usa esa referencia; por ejemplo, Hansons medio: 18 semanas; Pfitzinger medio: 11. Los demás casos mantienen valores generales de la app. Rango permitido: 4–24 semanas.
- Cinco o seis días: lunes/jueves trabajo de calidad (series o tempo), martes/viernes medio y sábado largo. Con cinco días descansas miércoles/domingo; con seis, el miércoles es suave y descansas domingo. El último sábado es la carrera.
- Calentamiento, repeticiones, recuperaciones, enfriamiento y total siempre visibles.
- Marca reciente opcional para separar condición actual del objetivo.
- «Predecir marcas» tiene sus propios datos: tu marca reciente de 3/5/10/15 km, medio, maratón u otra distancia entre 1.5 y 42.195 km. Compara al momento Daniels/Gilbert, Riegel 1.06 y Cameron para 5K, 10K, medio y maratón. Puedes añadir una segunda carrera para ajustar Riegel a tus dos resultados. No usa información del objetivo ni del entrenamiento.
- «Mi objetivo» muestra la marca equivalente más cercana con ambos modelos. El asterisco aclara que orienta, no impone un requisito ni garantiza el resultado.
- «Cómo leer tu entrenamiento» explica ritmo/km, repetición, recuperación, referencia calculada y descarga.
- Preferencias y pestañas guardadas, con historial local de hasta 20 ajustes recuperables; sin cuenta, base de datos ni llamadas a una API.

Daniels, Higdon, Hansons, Pfitzinger, McMillan, Tinman y FIRST cambian las reglas y estructura. Todos son adaptaciones propias al calendario solicitado de cinco o seis días. No reproducen planes oficiales ni garantizan alcanzar el objetivo.

Ritmo usa tu base real cuando la introduces, mantiene el volumen habitual fuera de su taper y calcula primero la carga de calidad, incluidas todas las pausas. Reparte el resto entre rodajes de apoyo y un largo con límite conservador atribuido. La evidencia orienta las decisiones; no existe una fórmula universal de PubMed que determine todos los kilómetros óptimos. Su eficacia deportiva aún no se ha validado. [Auditoría, matriz y reglas concretas](docs/SERIES-AUDIT.md).

El volumen semanal se selecciona automáticamente por método y distancia. La interfaz indica si procede de una referencia publicada o de un perfil intermedio adaptado por esta app. Pfitzinger usa los 48 km iniciales publicados para su nivel 2 en medio maratón y maratón. Hansons usa referencias de sus PDFs Advanced; Higdon 10K, el centro de su rango de entrada. Sin una cifra aplicable verificada se usa una base general por distancia, identificada como propia de la app. No se inventan kilometrajes distintos para cada nombre de entrenador. McMillan permite elegir L3/L4/L5: se convierten sus duraciones publicadas a km usando tus ritmos estimados y los días elegidos, con la cuenta visible. Pfitzinger permite elegir niveles 2/3/4 con sus cifras de primera semana. Puedes personalizar el volumen si lo prefieres.

El almacenamiento local conserva ajustes e historial al cerrar y abrir la página. No usa cookies ni envía estos registros al servidor. Los cambios rápidos de una barra se agrupan en un registro cuando dejas de moverla.

## Arquitectura

El motor es JavaScript independiente del DOM en `lib/training/`. `assets/app.js` coordina el entrenamiento; `assets/predictor.js` coordina el predictor. Las vistas están separadas por función en `method-view.js`, `pace-view.js`, `plan-view.js` y `prediction-view.js`; `views.js` solo reúne sus exportaciones. `tabs.js` controla las pestañas accesibles. No se necesita un framework ni una clase gigante para esta separación. Las declaraciones `.d.ts` y `types.ts` solo ayudan durante el desarrollo.

## Vista local opcional

Con Python, sin instalar nada del proyecto:

```sh
python3 -m http.server 5173 --bind 127.0.0.1
```

O con Node, sin npm install:

```sh
node scripts/serve-static.mjs --port 5173
```

Para comprobar el subdirectorio de GitHub Pages:

```sh
node scripts/serve-static.mjs --port 5173 --base /runningcallc/
```

## Pruebas opcionales de desarrollo

La publicación no ejecuta estas herramientas. Con Node 24 y las dependencias de desarrollo disponibles:

```sh
npm test
npm run typecheck
```

El scaffold histórico de Sites permanece para compatibilidad. Su publicación estática usa `node scripts/package-static.mjs`: solo copia archivos a `dist`, sin compilación. GitHub Pages sirve los originales y no necesita esa copia. Los adaptadores históricos de `app/api/` se conservan como ejemplos comprobados; no son endpoints activos en la versión estática.

Consulta [ARCHITECTURE.md](ARCHITECTURE.md), [SOURCES.md](SOURCES.md) y [VERIFICATION.md](VERIFICATION.md). La fuente MIT reutilizada de `vdot-runner`, su procedencia y licencia completa están en `lib/training/vendor/`.

La revisión de autores y sus límites está en [AUTHOR-AUDIT.md](AUTHOR-AUDIT.md). El plan muestra «Reglas verificadas» y «Qué cambia aquí», con enlace directo a la fuente original. Mantiene tus días solicitados y declara las adaptaciones; no se presenta como copia exacta de un programa oficial.

Los perfiles no se asignan por tiempo objetivo: 3:00 en maratón equivale a 4:16/km, pero no determina cuántos kilómetros ya toleras. Aquí se ofrecen perfiles compatibles con alguien que ya entrena; no se incorpora un programa de iniciación desde cero. La segunda evaluación y las referencias de código están en [SECOND-EVALUATION.md](SECOND-EVALUATION.md).
