# Ritmo

Calculadora reactiva de ritmos y preparación hasta la carrera. HTML, CSS y JavaScript nativos: funciona en GitHub Pages sin instalar dependencias, compilar ni levantar un backend.

## GitHub Pages

Publica la rama `main`, carpeta `/`, en Settings → Pages → Deploy from a branch. La página empieza en `index.html`; `.nojekyll` y las rutas relativas permiten servirla en `/runningcallc/`. No necesita GitHub Actions ni comandos de build.

Edita `index.html`, `assets/` o `lib/training/*.js` y sube los cambios. El navegador carga los módulos directamente. No abras el HTML con `file://`: los módulos necesitan HTTP, como el que ofrece GitHub Pages.

## Uso

- Cambia distancia, tiempo o uno de siete métodos y consulta los ritmos al momento.
- Cada método explica su base, cómo se estiman aquí los ritmos, para quién está pensado y por qué elegirlo, con enlace a la fuente del autor.
- Ajusta tiempo y ritmo/km con barras, teclado o botones −/+. Ambos controles permanecen sincronizados; las horas vacías cuentan como 0.
- Rodajes, series cortas de 200/300/400/500/600 m y largas de 600/800/1000/1200/1600/2000 m tienen pestañas propias.
- Los asteriscos explican cada tipo de serie. Cuando conviene acortar un tramo, la tabla propone una distancia y su tiempo al mismo ritmo.
- La referencia calculada destaca el centro del rango original; no se presenta como un ritmo ideal del entrenador.
- Mi plan tiene pestañas Semana 1…X. Solo muestra la semana elegida, sin fechas actuales.
- Referencias editables para alguien que ya entrena: 8 semanas para 5K/10K, 12 para medio y 18 para maratón. Rango permitido: 4–24 semanas.
- Cinco o seis días: lunes/jueves series, martes/viernes medio y sábado largo. Con cinco días descansas miércoles/domingo; con seis, el miércoles es suave y descansas domingo. El último sábado es la carrera.
- Calentamiento, repeticiones, recuperaciones, enfriamiento y total siempre visibles.
- Marca reciente opcional para separar condición actual del objetivo.
- «Predecir marcas» tiene sus propios datos: tu mejor 10K y el modelo Daniels/Gilbert o Riegel 1.06. Compara 5K, 10K, medio y maratón con las equivalencias de tu objetivo, sin cambiar los ritmos ni el plan.
- «Mi objetivo» muestra la marca equivalente más cercana con ambos modelos. El asterisco aclara que orienta, no impone un requisito ni garantiza el resultado.
- «Cómo leer tu entrenamiento» explica ritmo/km, repetición, recuperación, referencia calculada y descarga.
- Preferencias y pestañas guardadas, con historial local de hasta 20 ajustes recuperables; sin cuenta, base de datos ni llamadas a una API.

Daniels, Higdon, Hansons, Pfitzinger, McMillan, Tinman y FIRST cambian las reglas y estructura. Todos son adaptaciones propias al calendario solicitado de cinco o seis días. No reproducen planes oficiales ni garantizan alcanzar el objetivo.

El volumen semanal se selecciona automáticamente por método y distancia. La interfaz indica si procede de una referencia publicada o de un perfil intermedio adaptado por esta app. Pfitzinger usa los 48 km iniciales publicados para su nivel 2 en medio maratón y maratón. Los demás valores automáticos son adaptaciones explícitas, no prescripciones oficiales universales. Puedes personalizar el volumen si lo prefieres.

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
