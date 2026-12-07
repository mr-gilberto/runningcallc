import { equivalentPerformances, PREDICTION_MODELS, RACE_DISTANCES } from '../lib/training/predictions.js';
import { formatClock, formatPace } from '../lib/training/format.js';
import { escapeHtml } from './view-helpers.js';

export const raceName = distance => distance === 21.0975 ? 'Medio maratón' : distance === 42.195 ? 'Maratón' : `${distance} km`;

export function renderGoalEquivalents(target) {
  if (!target) return '<p class="field-help">Completa tu objetivo para ver marcas equivalentes.</p>';
  const distance = target.distanceKm === 5 ? 10 : RACE_DISTANCES[RACE_DISTANCES.indexOf(target.distanceKm) - 1];
  return `<h3>Una referencia para tu meta<a class="note-mark" href="#goal-equivalence-note" aria-label="Qué significa marca equivalente"><sup>*</sup></a></h3><p class="field-help">${raceName(distance)} a un nivel equivalente:</p><dl class="goal-equivalents">${PREDICTION_MODELS.map(model => `<div><dt>${model.id === 'daniels' ? 'Daniels / Gilbert' : 'Riegel 1.06'}</dt><dd>${formatClock(equivalentPerformances(target, model.id).find(row => row.distanceKm === distance).seconds)}</dd></div>`).join('')}</dl><p id="goal-equivalence-note" class="field-help"><strong>* Marca equivalente.</strong> Orienta sobre el nivel de tu meta. No es un requisito ni garantiza lograrla. Compara las cuatro distancias en <button type="button" class="inline-button" data-open-predictor>Predecir marcas</button>.</p>`;
}

export function renderPredictionTable(predictions, target, modelId) {
  const goal = target ? equivalentPerformances(target, modelId) : null;
  return `<table class="series-table prediction-table"><caption>Tiempos totales · horas:minutos:segundos cuando supera una hora</caption><thead><tr><th scope="col">Distancia</th><th scope="col">Desde tu 10K</th><th scope="col">Para tu objetivo<a class="note-mark" href="#prediction-goal-note" aria-label="Sobre las equivalencias del objetivo"><sup>*</sup></a></th></tr></thead><tbody>${RACE_DISTANCES.map((distance, index) => `<tr><th scope="row">${raceName(distance)}${distance === 10 ? '<small>Tu marca base</small>' : ''}${target?.distanceKm === distance ? '<small>Tu meta</small>' : ''}</th><td>${predictionCell(predictions?.[index])}</td><td>${predictionCell(goal?.[index])}</td></tr>`).join('')}</tbody></table><p id="prediction-goal-note" class="field-help"><strong>* Para tu objetivo</strong> muestra marcas equivalentes a ${target ? `${raceName(target.distanceKm)} en ${formatClock(target.seconds)}` : 'la meta que configures en Mi entrenamiento'}. Sirve para comparar; no exige haberlas corrido. Ambas columnas usan el modelo seleccionado.</p>`;
}

function predictionCell(row) {
  return row ? `<strong>${formatClock(row.seconds)}</strong><small>${formatPace(row.pace)}</small>` : '<span aria-label="Sin dato">—</span>';
}

export function renderPredictionModel(model) {
  return `<p>${escapeHtml(model.explanation)}</p><a href="${model.source}" target="_blank" rel="noreferrer">Cómo funciona este modelo</a>`;
}
