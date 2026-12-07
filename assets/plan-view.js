import { formatClock, formatDuration, formatKm, formatPace, formatPaceRange } from '../lib/training/format.js';
import { tabButton } from './tabs.js';
import { escapeHtml, renderNotes } from './view-helpers.js';
import { getMethodEvidence } from '../lib/training/evidence.js';
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const PHASES = { build: 'Construcción', recovery: 'Recuperación', taper: 'Descarga previa', race: 'Semana de carrera' };
const exactDuration = value => { const seconds = Math.round(value); return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${String(seconds % 60).padStart(2, '0')} s` : ''}`; };
const hasRange = range => Math.round(range.fast) !== Math.round(range.slow);
const shortDistance = meters => meters >= 1000 ? `${formatKm(meters / 1000)} km` : `${Math.round(meters)} m`;
const paceHint = segment => segment.pace ? `<small class="segment-pace"><span>Ritmo ${formatPace(segment.referencePace)}</span>${hasRange(segment.pace) ? `<span>Rango ${formatPaceRange(segment.pace)}</span>` : ''}</small>` : '';
const step = (label, content, hint = '', className = '') => `<div class="${className}"><span>${label}</span><strong>${content}</strong>${hint}</div>`;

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
  return `<article class="session-card session-${session.type}" aria-label="${DAYS[session.weekday]}: ${escapeHtml(session.title)}"><div class="session-date"><strong>${DAYS[session.weekday].slice(0, 3)}</strong></div><div class="session-main"><div class="session-heading"><h4>${escapeHtml(session.title)}</h4></div><p class="${rest ? 'rest-copy' : 'session-instruction'}">${escapeHtml(session.instruction)}</p>${!rest ? `<div class="session-steps">${segments}</div>` : ''}</div><div class="session-total">${rest ? '<span class="rest-label">Sin carrera</span>' : `<span>${session.type === 'race' ? 'Objetivo' : 'Total'}</span><strong>${formatDuration(session.durationSeconds)}</strong><small>${formatKm(session.distanceKm)} km</small>${session.referencePace !== undefined ? `<small class="session-pace-guide">${rep ? 'Ritmo de los tramos' : ['tempo', 'intervals'].includes(session.type) ? 'Ritmo de trabajo' : 'Ritmo'} ${formatPace(session.referencePace)}</small>` : ''}`}</div></article>`;
}

export function renderPreparation(plan, number) {
  const selected = plan.weeks[number - 1];
  const evidence = getMethodEvidence(plan.method.id, plan.target.distanceKm);
  const schedule = ['Series', 'Medio', plan.daysPerWeek === 6 ? 'Suave' : 'Descanso', selected.days[3].repetitions ? 'Series' : 'Tempo', 'Medio', selected.phase === 'race' ? 'Carrera' : 'Largo', 'Descanso'];
  return `<section class="plan-section" aria-labelledby="plan-heading"><div class="results-heading plan-top"><div><p class="eyebrow">DESDE TU BASE HASTA LA CARRERA</p><h2 id="plan-heading">Tu preparación, semana a semana</h2><p class="plan-date">${plan.weeks.length} semanas · ${plan.daysPerWeek} días · ${plan.method.name} · Ya vienes entrenando</p></div></div><div class="weekly-calendar" aria-label="Calendario de ${plan.daysPerWeek} días de carrera"><p>Tu semana, siempre con esta distribución</p><ol>${DAYS.map((day, index) => `<li class="calendar-${[0, 3].includes(index) ? 'quality' : index === 5 ? 'long' : selected.days[index].type === 'rest' ? 'rest' : selected.days[index].type === 'easy' ? 'easy' : 'medium'}" aria-label="${day}: ${schedule[index]}"><span>${day.slice(0, 3)}</span><strong>${schedule[index]}</strong></li>`).join('')}</ol></div>${renderNotes(plan.alerts)}<div class="method-evidence"><h3>Calendario adaptado a tus días</h3><p><strong>Reglas verificadas:</strong> ${escapeHtml(evidence.verified)}</p><p><strong>Qué cambia aquí:</strong> ${escapeHtml(evidence.adapted)}</p><a href="${escapeHtml(evidence.url)}" target="_blank" rel="noreferrer">Consultar la fuente original</a></div><p class="total-help">El total incluye calentamiento, recuperaciones y enfriamiento. La carrera sustituye la tirada del último sábado.</p><div class="week-tabs"><div class="week-tabs-scroll"><div class="week-tabs-list" role="tablist" aria-label="Semana de preparación">${plan.weeks.map(week => tabButton('week', week.number, `Semana ${week.number}${week.phase === 'race' ? ' · Carrera' : ''}`, week.number === number, 'week-tab')).join('')}</div></div><div id="week-panel" role="tabpanel" aria-labelledby="week-tab-${number}" tabindex="0"><section class="week-section"><header class="week-header"><div><span class="week-number">Semana ${number}</span><h3>${PHASES[selected.phase]}</h3><span class="weeks-remaining">${selected.weeksToRace ? `Faltan ${selected.weeksToRace} semanas` : 'Llegó tu carrera'}</span></div><div class="week-totals"><strong>${formatKm(selected.totalKm)} km</strong><span>${formatDuration(selected.totalSeconds)}</span></div></header><div class="session-list">${selected.days.map(renderSession).join('')}</div></section></div></div></section>`;
}
