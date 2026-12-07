import { formatClock, formatDuration, formatKm, formatPace, formatPaceRange } from '../lib/training/format.js';
import { tabButton } from './tabs.js';
import { shorterSeriesReference } from '../lib/training/pace-guide.js';

export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const PHASES = { build: 'Construcción', recovery: 'Recuperación', taper: 'Descarga previa', race: 'Semana de carrera' };
const exactDuration = value => { const seconds = Math.round(value); return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${String(seconds % 60).padStart(2, '0')} s` : ''}`; };
const hasRange = range => Math.round(range.fast) !== Math.round(range.slow);
const shortDistance = meters => meters >= 1000 ? `${formatKm(meters / 1000)} km` : `${Math.round(meters)} m`;
const paceHint = segment => segment.pace ? `<small class="segment-pace"><span>Guía ${formatPace(segment.referencePace)}</span>${hasRange(segment.pace) ? `<span>Rango ${formatPaceRange(segment.pace)}</span>` : ''}</small>` : '';
const step = (label, content, hint = '', className = '') => `<div class="${className}"><span>${label}</span><strong>${content}</strong>${hint}</div>`;
export const renderNotes = alerts => alerts.length ? `<div class="plan-notes"><div>${alerts.map(alert => `<p>${escapeHtml(alert)}</p>`).join('')}</div></div>` : '';
export const renderError = (title, error) => `<section class="input-error" role="alert"><div><h2>${title}</h2><p>${escapeHtml(error)}</p></div></section>`;

export function renderMethodExplanation(method) {
  const labels = [['basis', 'En qué se basa'], ['paces', 'Cómo salen tus ritmos'], ['audience', 'Para quién'], ['chooseWhen', 'Por qué elegirlo']];
  return `<strong>${escapeHtml(method.author)}</strong><dl class="method-rationale">${labels.map(([key, label]) => `<div><dt>${label}</dt><dd>${escapeHtml(method.rationale[key])}</dd></div>`).join('')}</dl><p class="method-basis-note">Con una marca reciente calculamos según ese rendimiento. Sin ella, los ritmos son una proyección de tu meta.</p><a class="method-source" href="${escapeHtml(method.sources[0].url)}" target="_blank" rel="noreferrer">Ver fuente del autor</a><small>Adaptación propia a tus 5 días. No es un plan oficial.</small>`;
}

const noteMark = (symbol, id) => `<a class="note-mark" href="#${id}" aria-label="Ver explicación ${symbol}"><sup>${symbol}</sup></a>`;
const markedTerm = (term, symbol, id) => { const last = term.lastIndexOf(' '); return `${term.slice(0, last)} <span class="note-term">${term.slice(last + 1)}${noteMark(symbol, id)}</span>`; };

export function renderPaces(calculator, selected) {
  let content;
  if (selected === 'runs') {
    content = `<div class="pace-grid">${calculator.examples.filter(example => example.unit === 'en total').map(example => `<article class="pace-item guide-card"><h3 class="pace-item-name">${example.label}</h3><span class="guide-label">Ritmo guía</span><strong class="guide-value">${formatPace(example.referencePace)}</strong><span class="pace-range">Rango ${formatPaceRange(example.pace)}</span><span class="pace-example">${example.example}<strong>≈ ${formatDuration(example.referenceTime)}</strong></span></article>`).join('')}</div>`;
  } else if (selected === 'short') {
    content = `<div class="series-heading"><h3>De 200 a 600 metros</h3><p>Cada fila muestra el tiempo de una repetición. Después recuperas; el plan indica cuántas hacer.</p></div>
      <table class="series-table short-series-table"><caption>Tiempo de una repetición · minutos:segundos</caption><thead><tr><th scope="col">Distancia</th><th scope="col">Tiempo guía</th><th scope="col">Ritmo guía</th></tr></thead><tbody>${calculator.series.short.map(row => `<tr><th scope="row">${row.distanceMeters} m</th><td><div class="series-time"><strong>${formatClock(row.referenceSeconds)}</strong>${durationNote(row, '*', 'short-distance-note')}</div></td><td class="series-pace">${formatPace(row.referencePace)}</td></tr>`).join('')}</tbody></table>
      <div class="series-explanations" aria-label="Cómo leer las repeticiones cortas"><p id="short-distance-note"><strong>* Una opción más corta.</strong> Para este trabajo de rapidez, la app propone tramos de hasta 2 minutos cada uno. Si una distancia tarda más, la sugerencia te da otra más corta al mismo ritmo para repetirla con descansos. Es una referencia para estas series; no limita cuánto dura un rodaje.</p></div>`;
  } else {
    const fastName = calculator.method.id === 'tinman' ? 'Series controladas' : 'Series rápidas';
    const fastMeaning = calculator.method.id === 'tinman'
      ? 'Tramos al esfuerzo que podrías sostener unos 30–35 minutos en carrera. Aquí los repites con recuperación; no hace falta correr al máximo.'
      : 'Tramos exigentes para trabajar velocidad. Corre al tiempo indicado y recupera entre repeticiones; evita salir al máximo.';
    const sustainedName = calculator.method.id === 'hansons' ? 'Ritmo de carrera' : 'Ritmo sostenido';
    const sustainedMeaning = calculator.method.id === 'hansons'
      ? 'Tramos al ritmo de competición estimado para tu distancia, para practicarlo y ganar resistencia específica.'
      : 'Tramos a un esfuerzo exigente y estable para trabajar resistencia. «Controlado» quiere decir mantener el ritmo indicado, sin acelerar cada vez más; no es un rodaje suave.';
    content = `<div class="series-heading"><h3>De 600 a 2,000 metros</h3><p>Cada tiempo corresponde a una repetición. Por ejemplo, 4 × 1.000 m son cuatro tramos de 1.000 m, recuperando entre ellos.</p></div>
      <table class="series-table long-series-table"><caption>Tiempo de una repetición · minutos:segundos</caption><thead><tr><th scope="col">Distancia</th><th scope="col">${markedTerm(fastName, '*', 'fast-series-note')}</th><th scope="col">${markedTerm(sustainedName, '**', 'sustained-series-note')}</th></tr></thead><tbody>${calculator.series.long.map(row => `<tr><th scope="row">${row.distanceMeters.toLocaleString('es-MX')} m</th><td>${seriesTime(row.fast)}</td><td>${seriesTime(row.controlled)}</td></tr>`).join('')}</tbody></table>
      <div class="series-explanations" aria-label="Qué significa cada columna"><h4>Cómo leer esta tabla</h4><p id="fast-series-note"><strong>* ${fastName}.</strong> ${fastMeaning}</p><p id="sustained-series-note"><strong>** ${sustainedName}.</strong> ${sustainedMeaning}</p><p id="long-distance-note"><strong>*** Una opción más corta.</strong> Para la primera columna, esta app propone esfuerzos de hasta 5 minutos cada uno. Si una distancia tarda más, te ofrece otra más corta al mismo ritmo para repetirla con descansos. La tirada larga y los rodajes tienen otras duraciones.</p></div>`;
  }
  return `<section class="pace-section" aria-labelledby="paces-heading"><div class="results-heading"><div><p class="eyebrow">UNA REFERENCIA FÁCIL DE LEER</p><h2 id="paces-heading">Tus ritmos, de un vistazo</h2></div><span class="basis-badge ${calculator.paceBasis === 'recent' ? 'basis-recent' : ''}">${calculator.paceBasis === 'recent' ? 'Basados en tu marca reciente' : 'Ritmos del objetivo'}</span></div><p class="guide-explanation">Guía = centro del rango, redondeado para orientarte. No es un único ritmo ideal.</p><div class="pace-tabs"><div class="pace-tabs-list" role="tablist" aria-label="Tipo de entrenamiento">${[['runs', 'Rodajes'], ['short', 'Series cortas'], ['long', 'Series largas']].map(([value, label]) => tabButton('pace', value, label, selected === value, 'pace-tab')).join('')}</div><div id="pace-panel" class="pace-tab-panel" role="tabpanel" aria-labelledby="pace-tab-${selected}" tabindex="0">${content}</div></div><p class="series-plan-help">Las repeticiones y los descansos exactos están en <strong>Mi plan</strong>.</p>${renderNotes(calculator.alerts)}</section>`;
}

function durationNote(row, symbol, id) {
  if (row.withinDuration) return '';
  const alternative = shorterSeriesReference(row);
  const text = alternative ? `Prueba ${alternative.distanceMeters.toLocaleString('es-MX')} m en <span class="note-term">${formatClock(alternative.referenceSeconds)}${noteMark(symbol, id)}</span>` : `Prueba un tramo más <span class="note-term">corto${noteMark(symbol, id)}</span>`;
  return `<p class="series-limit">${text}</p>`;
}
function seriesTime(row) { return `<div class="series-time"><strong>${formatClock(row.referenceSeconds)}</strong><span>${formatPace(row.referencePace)}</span>${durationNote(row, '***', 'long-distance-note')}</div>`; }

function renderSession(session) {
  const rest = session.type === 'rest';
  const rep = session.repetitions;
  const first = session.segments.find(segment => segment.kind === 'warmup');
  const last = session.segments.find(segment => segment.kind === 'cooldown');
  const range = rep && hasRange(rep.workSeconds) ? `<small>Rango ${exactDuration(rep.workSeconds.fast)} – ${exactDuration(rep.workSeconds.slow)}</small>` : '';
  const segments = rep ? [
    first ? step('Calienta', `${formatDuration(first.durationSeconds)} · ${formatKm(first.distanceKm)} km`, paceHint(first)) : '',
    step(`Cada tramo de ${shortDistance(rep.distanceMeters)}`, exactDuration(rep.referenceWorkSeconds), range, 'work-step'),
    step('Entre los tramos', `Trota ${exactDuration(rep.recoverySeconds)}`),
    last ? step('Termina', `${formatDuration(last.durationSeconds)} · ${formatKm(last.distanceKm)} km`, paceHint(last)) : '',
  ].join('') : session.segments.map(segment => step(segment.label, `${formatDuration(segment.durationSeconds)} · ${formatKm(segment.distanceKm)} km`, paceHint(segment))).join('');
  return `<article class="session-card session-${session.type}" aria-label="${DAYS[session.weekday]}: ${escapeHtml(session.title)}"><div class="session-date"><strong>${DAYS[session.weekday].slice(0, 3)}</strong></div><div class="session-main"><div class="session-heading"><h4>${escapeHtml(session.title)}</h4></div><p class="${rest ? 'rest-copy' : 'session-instruction'}">${escapeHtml(session.instruction)}</p>${!rest ? `<div class="session-steps">${segments}</div>` : ''}</div><div class="session-total">${rest ? '<span class="rest-label">Sin carrera</span>' : `<span>${session.type === 'race' ? 'Objetivo' : 'Total'}</span><strong>${formatDuration(session.durationSeconds)}</strong><small>${formatKm(session.distanceKm)} km</small>${session.referencePace !== undefined ? `<small class="session-pace-guide">Guía ${formatPace(session.referencePace)}</small>` : ''}`}</div></article>`;
}

export function renderPreparation(plan, number) {
  const selected = plan.weeks[number - 1];
  const schedule = ['Series', 'Medio', 'Descanso', 'Series', 'Medio', selected.phase === 'race' ? 'Carrera' : 'Largo', 'Descanso'];
  return `<section class="plan-section" aria-labelledby="plan-heading"><div class="results-heading plan-top"><div><p class="eyebrow">DESDE TU BASE HASTA LA CARRERA</p><h2 id="plan-heading">Tu preparación, semana a semana</h2><p class="plan-date">${plan.weeks.length} semanas · ${plan.method.name} · Ya vienes entrenando</p></div></div><div class="weekly-calendar" aria-label="Calendario fijo de cinco días"><p>Tu semana, siempre con esta distribución</p><ol>${DAYS.map((day, index) => `<li class="calendar-${[0, 3].includes(index) ? 'quality' : index === 5 ? 'long' : [2, 6].includes(index) ? 'rest' : 'medium'}" aria-label="${day}: ${schedule[index]}"><span>${day.slice(0, 3)}</span><strong>${schedule[index]}</strong></li>`).join('')}</ol></div>${renderNotes(plan.alerts)}<p class="total-help">El total incluye calentamiento, recuperaciones y enfriamiento. La carrera sustituye la tirada del último sábado.</p><div class="week-tabs"><div class="week-tabs-scroll"><div class="week-tabs-list" role="tablist" aria-label="Semana de preparación">${plan.weeks.map(week => tabButton('week', week.number, `Semana ${week.number}${week.phase === 'race' ? ' · Carrera' : ''}`, week.number === number, 'week-tab')).join('')}</div></div><div id="week-panel" role="tabpanel" aria-labelledby="week-tab-${number}" tabindex="0"><section class="week-section"><header class="week-header"><div><span class="week-number">Semana ${number}</span><h3>${PHASES[selected.phase]}</h3><span class="weeks-remaining">${selected.weeksToRace ? `Faltan ${selected.weeksToRace} semanas` : 'Llegó tu carrera'}</span></div><div class="week-totals"><strong>${formatKm(selected.totalKm)} km</strong><span>${formatDuration(selected.totalSeconds)}</span></div></header><div class="session-list">${selected.days.map(renderSession).join('')}</div></section></div></div></section>`;
}
