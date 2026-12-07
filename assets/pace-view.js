import { formatClock, formatDuration, formatPace, formatPaceRange } from '../lib/training/format.js';
import { tabButton } from './tabs.js';
import { buildSeriesCatalogue, shorterSeriesReference } from '../lib/training/pace-guide.js';
import { renderNotes } from './view-helpers.js';
const hasRange = range => Math.round(range.fast) !== Math.round(range.slow);

const noteMark = (symbol, id) => `<a class="note-mark" href="#${id}" aria-label="Ver explicación ${symbol}"><sup>${symbol}</sup></a>`;
const markedTerm = (term, symbol, id) => { const last = term.lastIndexOf(' '); return `${term.slice(0, last)} <span class="note-term">${term.slice(last + 1)}${noteMark(symbol, id)}</span>`; };

export function renderPaces(calculator, selected, week = 1, activation = false) {
  const series = buildSeriesCatalogue(calculator.paces, calculator.method.id, { distanceKm: calculator.target.distanceKm, week, activation });
  const phase = calculator.method.id === 'hansons' && calculator.target.distanceKm >= 20 ? `Semana ${week} · ${activation ? 'activación de carrera' : week >= 11 ? 'fase específica' : 'fase inicial'}. ` : '';
  const profile = selected === 'short' ? series.shortProfile : series.longProfile;
  const profileText = `<p class="work-profile-summary"><strong>${phase}${profile.label}.</strong> ${profile.purpose} ${profile.recovery}</p>`;
  let content;
  if (selected === 'runs') {
    content = `<div class="pace-grid">${calculator.examples.filter(example => example.unit === 'en total').map(example => `<article class="pace-item guide-card"><h3 class="pace-item-name">${example.label}</h3><span class="guide-label">Referencia calculada</span><strong class="guide-value">${formatPace(example.referencePace)}</strong><span class="pace-range">Rango ${formatPaceRange(example.pace)}</span><span class="pace-example">${example.example}<strong>≈ ${formatDuration(example.referenceTime)}</strong></span></article>`).join('')}</div>`;
  } else if (selected === 'short') {
    content = `<div class="series-heading"><h3>De 200 a 600 metros</h3><p>Cada fila muestra el tiempo de una repetición. Usa el ritmo de trabajo del método; no todas estas distancias forman parte de su plan original. Mi plan indica cuáles correr y cuántas hacer.</p>${profileText}</div>
      <table class="series-table short-series-table"><caption>Tiempo de una repetición · minutos:segundos</caption><thead><tr><th scope="col">Distancia</th><th scope="col">Tiempo calculado</th><th scope="col">Referencia calculada</th></tr></thead><tbody>${series.short.map(row => `<tr><th scope="row">${row.distanceMeters} m</th><td><div class="series-time"><strong>${formatClock(row.referenceSeconds)}</strong>${durationNote(row, '*', 'short-distance-note')}</div></td><td class="series-pace">${formatPace(row.referencePace)}</td></tr>`).join('')}</tbody></table>
      <div class="series-explanations" aria-label="Cómo leer las repeticiones cortas"><p id="short-distance-note"><strong>* ${profile.limitSeconds === null ? 'Duración según la intensidad' : 'Una opción más corta'}.</strong> ${profile.limitSeconds === null ? 'Esta intensidad no usa el límite de 2 o 5 minutos de otros trabajos. El plan limita el trabajo total.' : `Para esta intensidad, el límite de referencia es ${profile.limitSeconds / 60} minutos por tramo.`} ${profile.limitSeconds !== null ? 'Si una distancia supera el límite, la sugerencia ofrece otra más corta al mismo ritmo.' : 'Mi plan indica qué distancia y cuántas repeticiones corresponden.'} Es una referencia para estas series; no limita cuánto dura un rodaje.</p></div>`;
  } else {
    const fastName = profile.kind === 'cv' ? 'Series controladas' : profile.kind === 'strength' ? 'Resistencia específica' : 'Series rápidas';
    const fastMeaning = `${profile.purpose} ${profile.feel}`;
    const sustainedName = calculator.method.id === 'hansons' ? 'Ritmo de carrera' : 'Ritmo sostenido';
    const sustainedMeaning = calculator.method.id === 'hansons'
      ? 'Tramos al ritmo de competición estimado para tu distancia, para practicarlo y ganar resistencia específica.'
      : 'Tramos a un esfuerzo exigente y estable para trabajar resistencia. «Controlado» quiere decir mantener el ritmo indicado, sin acelerar cada vez más; no es un rodaje suave.';
    content = `<div class="series-heading"><h3>De 600 a 2,000 metros</h3><p>Cada tiempo corresponde a una repetición. Por ejemplo, 4 × 1.000 m son cuatro tramos de 1.000 m, recuperando entre ellos.</p>${profileText}</div>
      <table class="series-table long-series-table"><caption>Tiempo de una repetición · minutos:segundos</caption><thead><tr><th scope="col">Distancia</th><th scope="col">${markedTerm(fastName, '*', 'fast-series-note')}</th><th scope="col">${markedTerm(sustainedName, '**', 'sustained-series-note')}</th></tr></thead><tbody>${series.long.map(row => `<tr><th scope="row">${row.distanceMeters.toLocaleString('es-MX')} m</th><td>${seriesTime(row.fast)}</td><td>${seriesTime(row.controlled)}</td></tr>`).join('')}</tbody></table>
      <div class="series-explanations" aria-label="Qué significa cada columna"><h4>Cómo leer esta tabla</h4><p id="fast-series-note"><strong>* ${fastName}.</strong> ${fastMeaning}</p><p id="sustained-series-note"><strong>** ${sustainedName}.</strong> ${sustainedMeaning}</p><p id="long-distance-note"><strong>${profile.limitSeconds === null ? 'Duración del trabajo' : '*** Una opción más corta'}.</strong> ${profile.limitSeconds === null ? 'CV y resistencia específica no usan el límite de 5 minutos de los intervalos de potencia aeróbica. El plan limita el trabajo total y muestra los tramos concretos.' : `Para la primera columna, el límite de referencia es ${profile.limitSeconds / 60} minutos por tramo.`} ${profile.limitSeconds !== null ? 'Si una distancia supera ese límite, la sugerencia ofrece otra más corta al mismo ritmo.' : ''} La tirada larga y los rodajes tienen otras duraciones.</p></div>`;
  }
  return `${calculator.paceBasis === 'goal' ? '<div class="simulation-banner"><strong>Simulación de tu meta.</strong> Estos ritmos no demuestran tu condición actual. <a href="#current-heading">Añade una marca real</a> para ajustarlos.</div>' : ''}<section class="pace-section" aria-labelledby="paces-heading"><div class="results-heading"><div><p class="eyebrow">UNA REFERENCIA FÁCIL DE LEER</p><h2 id="paces-heading">Tus ritmos, de un vistazo</h2></div><span class="basis-badge ${calculator.paceBasis === 'recent' ? 'basis-recent' : ''}">${calculator.paceBasis === 'recent' ? 'Basados en tu marca reciente' : 'Ritmos del objetivo'}</span></div><p class="training-basis">${calculator.fitnessReference ? `Base real: ${calculator.fitnessReference.distanceKm} km en ${formatClock(calculator.fitnessReference.seconds)}. La meta sigue siendo ${formatClock(calculator.target.seconds)} en ${calculator.target.distanceKm} km.` : 'Base: tu meta simulada; falta una marca real para estimar tu condición actual.'}</p><p class="guide-explanation">Referencia calculada = centro del rango redondeado. No es un ritmo ideal indicado por el entrenador. Los ritmos fijos mantienen su valor.</p><div class="pace-tabs"><div class="pace-tabs-list" role="tablist" aria-label="Tipo de entrenamiento">${[['runs', 'Rodajes'], ['short', 'Series cortas'], ['long', 'Series largas']].map(([value, label]) => tabButton('pace', value, label, selected === value, 'pace-tab')).join('')}</div><div id="pace-panel" class="pace-tab-panel" role="tabpanel" aria-labelledby="pace-tab-${selected}" tabindex="0">${content}</div></div><p class="series-plan-help">${calculator.method.id === 'hansons' ? 'En Hansons, la primera columna sigue la semana seleccionada en Mi plan: desde la semana 11 muestra resistencia específica, salvo la activación de carrera. ' : ''}Las repeticiones y los descansos exactos están en <strong>Mi plan</strong>.</p>${renderNotes(calculator.alerts)}</section>`;
}

function durationNote(row, symbol, id) {
  if (row.withinDuration) return '';
  const alternative = shorterSeriesReference(row);
  const text = alternative ? `Prueba ${alternative.distanceMeters.toLocaleString('es-MX')} m en <span class="note-term">${formatClock(alternative.referenceSeconds)}${noteMark(symbol, id)}</span>` : `Prueba un tramo más <span class="note-term">corto${noteMark(symbol, id)}</span>`;
  return `<p class="series-limit">${text}</p>`;
}
function seriesTime(row) { return `<div class="series-time"><strong>${formatClock(row.referenceSeconds)}</strong><span>${formatPace(row.referencePace)}</span>${durationNote(row, '***', 'long-distance-note')}</div>`; }

