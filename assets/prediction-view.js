import { equivalentPerformances, PREDICTION_MODELS, RACE_DISTANCES } from '../lib/training/predictions.js';
import { formatClock, formatPace } from '../lib/training/format.js';
import { escapeHtml } from './view-helpers.js';

export const raceName = distance => distance === 21.0975 ? 'Medio maratón' : distance === 42.195 ? 'Maratón' : `${distance} km`;

export function renderGoalEquivalents(target) {
  if (!target) return '<p class="field-help">Completa tu objetivo para ver marcas equivalentes.</p>';
  const distance = target.distanceKm === 5 ? 10 : RACE_DISTANCES[RACE_DISTANCES.indexOf(target.distanceKm) - 1];
  return `<h3>Una referencia para tu meta<a class="note-mark" href="#goal-equivalence-note" aria-label="Qué significa marca equivalente"><sup>*</sup></a></h3><p class="field-help">${raceName(distance)} a un nivel equivalente:</p><dl class="goal-equivalents">${PREDICTION_MODELS.slice(0, 2).map(model => `<div><dt>${model.id === 'daniels' ? 'Daniels / Gilbert' : 'Riegel 1.06'}</dt><dd>${formatClock(equivalentPerformances(target, model.id).find(row => row.distanceKm === distance).seconds)}</dd></div>`).join('')}</dl><p id="goal-equivalence-note" class="field-help"><strong>* Marca equivalente.</strong> Orienta sobre el nivel de tu meta. No es un requisito ni garantiza lograrla. Para calcular desde una marca reciente, abre <button type="button" class="inline-button" data-open-predictor>Predecir marcas</button>.</p>`;
}

export function renderPredictionTable(predictions, { distanceKm = 10, personal = false } = {}) {
  const models = [...PREDICTION_MODELS, ...(personal ? [{ id: 'personal', name: 'Personal · 2 marcas' }] : [])];
  return `<p class="field-help">Desliza la tabla si no ves todos los modelos.</p><div class="prediction-table-scroll" role="region" aria-label="Comparación de modelos de predicción" tabindex="0"><table class="series-table prediction-table"><caption>Tiempos totales y ritmo/km · base: ${Number.isFinite(distanceKm) ? raceName(distanceKm) : 'pendiente'}</caption><thead><tr><th scope="col">Distancia</th>${models.map(model => `<th scope="col">${model.name}</th>`).join('')}</tr></thead><tbody>${RACE_DISTANCES.map((distance, index) => `<tr><th scope="row">${raceName(distance)}${distance === distanceKm ? '<small>Tu marca base</small>' : ''}</th>${models.map(model => `<td>${predictionCell(predictions?.[model.id]?.[index])}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="field-help">Cada columna es una estimación; la diferencia entre modelos no es un intervalo de confianza.</p>`;
}

function predictionCell(row) {
  return row ? `<strong>${formatClock(row.seconds)}</strong><small>${formatPace(row.pace)}</small>` : '<span aria-label="Sin dato">—</span>';
}

export function renderPredictionModel(model) {
  return `<p>${escapeHtml(model.explanation)}</p><a href="${model.source}" target="_blank" rel="noreferrer">Cómo funciona este modelo</a>`;
}
