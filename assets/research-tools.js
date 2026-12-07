import { forecastRaces, predictHalfFromCooper, estimateCriticalSpeed } from '../lib/training/forecast.js';
import { analyseGpx, simulateCourse, COURSE_LIMITS } from '../lib/training/course.js';
import { formatClock, formatPace, formatKm } from '../lib/training/format.js';
import { escapeHtml } from './view-helpers.js';

const notes = warnings => warnings.map(warning => `<p class="field-help">${escapeHtml(warning)}</p>`).join('');

export function connectResearchTools(root) {
  let context = null;
  const routes = { source: null, target: null };
  const failures = { source: '', target: '' };
  const requests = { source: 0, target: 0 };
  const fieldNames = ['cooperMeters', 'cs400', 'cs800', 'cs5000', 'courseDistance'];
  const field = name => root.querySelector(`[name="${name}"]`);
  try {
    const saved = JSON.parse(localStorage.getItem('ritmo.field-tests.v1') ?? '{}');
    for (const key of fieldNames) if (typeof saved[key] === 'string' && saved[key].length < 20) field(key).value = saved[key];
  } catch { /* Optional test inputs never block the predictor. */ }
  root.addEventListener('input', event => {
    if (!fieldNames.includes(event.target.name)) return;
    const state = Object.fromEntries(fieldNames.map(key => [key, field(key).value]));
    try { localStorage.setItem('ritmo.field-tests.v1', JSON.stringify(state)); }
    catch { /* The main data status reports unavailable storage. */ }
    renderTests(); renderCourse();
  });
  root.addEventListener('change', async event => {
    if (!['sourceGpx', 'targetGpx'].includes(event.target.name)) return;
    const kind = event.target.name === 'sourceGpx' ? 'source' : 'target';
    const request = ++requests[kind];
    routes[kind] = null; failures[kind] = '';
    const file = event.target.files[0];
    if (file) {
      try {
        if (file.size > COURSE_LIMITS.maxBytes) throw new Error('El GPX supera 5 MiB.');
        const text = await file.text();
        if (request !== requests[kind]) return;
        routes[kind] = analyseGpx(text);
      } catch (error) { if (request === requests[kind]) failures[kind] = error.message; }
    }
    renderCourse();
  });
  root.querySelector('[data-clear-course]').addEventListener('click', () => {
    for (const kind of ['source', 'target']) { requests[kind]++; routes[kind] = null; failures[kind] = ''; }
    field('sourceGpx').value = ''; field('targetGpx').value = ''; renderCourse();
  });
  function renderTests() {
    const cooper = root.querySelector('#cooper-result');
    cooper.innerHTML = '';
    if (field('cooperMeters').value) {
      try {
        const result = predictHalfFromCooper(Number(field('cooperMeters').value));
        cooper.innerHTML = `<div class="research-result"><span>Medio maratón · Cooper 2020</span><strong>≈ ${formatClock(Math.round(result.seconds / 60) * 60)}</strong><span>${formatPace(result.pace)}</span></div>${notes(result.warnings)}<p class="field-help">Límite de entrada de la app: 1,000–5,000 m; el artículo no publica los extremos de metros observados. No hay rango individual calibrado.</p><a href="${result.source}" target="_blank" rel="noreferrer">Ver estudio</a>`;
      } catch (error) { cooper.innerHTML = `<p class="prediction-error" role="alert">${escapeHtml(error.message)}</p>`; }
    }
    const output = root.querySelector('#cs-result');
    output.innerHTML = '';
    if ([400, 800, 5000].every(distance => field(`cs${distance}`).value)) {
      try {
        const result = estimateCriticalSpeed([400, 800, 5000].map(distance => ({ distanceM: distance, seconds: Number(field(`cs${distance}`).value) * (distance === 5000 ? 60 : 1) })));
        output.innerHTML = `<div class="research-result"><span>Velocidad crítica estimada</span><strong>${formatPace(result.pace)}</strong><span>D′ ${Math.round(result.dPrimeM)} m · R² ${result.rSquared.toFixed(3)}</span></div>${notes(result.warnings)}<p class="field-help">D′ es el intercepto del ajuste distancia–tiempo; no representa una distancia que puedas añadir a cualquier carrera. Tres esfuerzos no acreditan preparación de maratón.</p><a href="${result.source}" target="_blank" rel="noreferrer">Método y limitaciones</a>`;
      } catch (error) { output.innerHTML = `<p class="prediction-error" role="alert">${escapeHtml(error.message)}</p>`; }
    } else if ([400, 800, 5000].some(distance => field(`cs${distance}`).value)) output.innerHTML = '<p class="field-help">Completa los tres esfuerzos para calcular CS.</p>';
  }
  function renderCourse() {
    const output = root.querySelector('#course-result');
    let content = ['source', 'target'].map(kind => {
      const route = routes[kind];
      return failures[kind] ? `<p class="prediction-error" role="alert">${kind === 'source' ? 'Origen' : 'Objetivo'}: ${escapeHtml(failures[kind])}</p>` : route ? `<article class="course-summary"><h4>${kind === 'source' ? 'Recorrido de tu marca base' : 'Recorrido objetivo'}</h4><p>${formatKm(route.distanceKm)} km · D+ ${route.ascentM === null ? 'sin dato' : `${Math.round(route.ascentM)} m`} · D− ${route.descentM === null ? 'sin dato' : `${Math.round(route.descentM)} m`}</p>${profileSvg(route)}${notes(route.warnings)}</article>` : '';
    }).join('');
    if (routes.target) {
      try {
        if (!context?.forecast || !context.input) throw new Error('Introduce primero una marca válida en el predictor.');
        const distanceKm = Number(field('courseDistance').value);
        if (Math.abs(routes.target.distanceKm / distanceKm - 1) > .05) throw new Error('La distancia del GPX objetivo no coincide con la elegida (tolerancia del producto: 5%).');
        let flat = context.forecast.rows.find(row => row.distanceKm === distanceKm);
        if (routes.source) {
          const source = routes.source;
          if (Math.abs(source.distanceKm / context.input.performance.distanceKm - 1) > .05) throw new Error('El GPX de origen no coincide con la distancia de tu marca base.');
          if (!source.simulationEligible) throw new Error('El GPX de origen no permite una simulación; revisa sus limitaciones.');
          const simulatedInput = { ...context.input, performance: { ...context.input.performance, seconds: context.input.performance.seconds / source.energyFactor } };
          flat = forecastRaces(simulatedInput).rows.find(row => row.distanceKm === distanceKm);
        }
        if (!flat?.seconds) throw new Error('Faltan los datos necesarios para estimar esa distancia.');
        const result = simulateCourse(flat.seconds, routes.target);
        content += result.seconds ? `<div class="research-result"><span>Escenario energético · separado del pronóstico</span><strong>≈ ${formatClock(Math.round(result.seconds / 60) * 60)}</strong><span>Para ${formatKm(distanceKm)} km · ${formatPace(result.seconds / distanceKm)}</span></div><p class="field-help">${routes.source ? 'Normalizamos energéticamente el recorrido de la marca base y simulamos el objetivo.' : 'Asumimos una marca base en terreno llano.'} No trasladamos el rango estadístico a este escenario. La segunda marca, si existe, se supone llana.</p>` : '<p class="field-help">Conservamos el análisis del recorrido, pero no convertimos sus pendientes a tiempo.</p>';
      } catch (error) { content += `<p class="forecast-caution">${escapeHtml(error.message)}</p>`; }
      content += '<a href="https://doi.org/10.1152/japplphysiol.01177.2001" target="_blank" rel="noreferrer">Base experimental: Minetti 2002</a>';
    }
    output.innerHTML = content;
  }
  renderTests(); renderCourse();
  return { setForecast(value) { context = value; renderCourse(); } };
}

function profileSvg(route) {
  if (route.ascentM === null) return '';
  let distance = 0, height = 0, previousTrack = -1;
  const tracks = [], all = [];
  for (const segment of route.segments) {
    if (segment.trackSegment !== previousTrack) { tracks.push([]); height = 0; tracks.at(-1).push([distance, height]); previousTrack = segment.trackSegment; }
    distance += segment.distanceM; height += segment.grade * segment.distanceM;
    const point = [distance, height]; tracks.at(-1).push(point); all.push(point);
  }
  const heights = all.map(point => point[1]);
  const low = heights.reduce((min, height) => Math.min(min, height), 0), high = heights.reduce((max, height) => Math.max(max, height), 1);
  const paths = tracks.map(track => { const stride = Math.max(1, Math.ceil(track.length / 600)); const visible = track.filter((_, index) => index % stride === 0 || index === track.length - 1); return `<path d="${visible.map(([x, y], index) => `${index ? 'L' : 'M'}${(8 + x / distance * 584).toFixed(1)},${(110 - (y - low) / (high - low) * 96).toFixed(1)}`).join(' ')}"/>`; }).join('');
  return `<svg class="course-profile" viewBox="0 0 600 120" role="img" aria-label="Perfil relativo del recorrido; cada segmento comienza con altura relativa cero"><title>Perfil relativo del recorrido</title>${paths}</svg>`;
}
