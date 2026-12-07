import { escapeHtml } from './view-helpers.js';

export function renderMethodExplanation(method, daysPerWeek = 5) {
  const labels = [['basis', 'En qué se basa'], ['paces', 'Cómo salen tus ritmos'], ['audience', 'Para quién'], ['chooseWhen', 'Por qué elegirlo']];
  return `<strong>${escapeHtml(method.author)}</strong><dl class="method-rationale">${labels.map(([key, label]) => `<div><dt>${label}</dt><dd>${escapeHtml(method.rationale[key])}</dd></div>`).join('')}</dl><p class="method-basis-note">Con una marca reciente calculamos según ese rendimiento. Sin ella, los ritmos son una proyección de tu meta.</p><a class="method-source" href="${escapeHtml(method.sources[0].url)}" target="_blank" rel="noreferrer">${method.id === 'ritmo' ? 'Consultar evidencia científica' : 'Ver fuente del autor'}</a><small>${method.id === 'ritmo' ? 'Método propio con principios publicados; aún sin validación deportiva del generador.' : `Adaptación propia a tus ${daysPerWeek} días. No es un plan oficial.`}</small>`;
}

