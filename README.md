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
- El ritmo guía destaca una referencia dentro del rango original; no se presenta como un único ritmo ideal.
- Mi plan tiene pestañas Semana 1…X. Solo muestra la semana elegida, sin fechas actuales.
- Referencias editables para alguien que ya entrena: 8 semanas para 5K/10K, 12 para medio y 18 para maratón. Rango permitido: 4–24 semanas.
- Lunes/jueves series; martes/viernes rodaje medio; sábado largo; miércoles/domingo descanso. El último sábado es la carrera.
- Calentamiento, repeticiones, recuperaciones, enfriamiento y total siempre visibles.
- Marca reciente opcional para separar condición actual del objetivo.
- Preferencias locales; sin cuenta, base de datos, llamadas a una API ni servicios externos.

Daniels, Higdon, Hansons, Pfitzinger, McMillan, Tinman y FIRST cambian las reglas y estructura. Todos son adaptaciones propias al calendario solicitado. No reproducen planes oficiales ni garantizan alcanzar el objetivo.

## Arquitectura

El motor es JavaScript independiente del DOM en `lib/training/`. `assets/app.js` coordina los datos, `assets/views.js` presenta los resultados y `assets/tabs.js` controla las pestañas accesibles. No se necesita un framework ni clases adicionales para esta separación. Las declaraciones `.d.ts` y `types.ts` solo ayudan durante el desarrollo.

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
