import { PREDICTION_MODELS, predictFrom10K } from '../lib/training/predictions.js';
import { goalTimeBounds } from '../lib/training/pacing.js';
import { goalTimeFields, readGoalSeconds } from './goal-controls.js';
import { formatClock } from '../lib/training/format.js';
import { renderPredictionModel, renderPredictionTable } from './prediction-view.js';

const KEY = 'ritmo.predictor.v1';
const defaults = { hours: '0', minutes: '', seconds: '0', modelId: 'daniels' };

export function readPredictorState(raw) {
  const state = { ...defaults };
  if (!raw || typeof raw !== 'object') return state;
  for (const key of ['hours', 'minutes', 'seconds']) if (typeof raw[key] === 'string' && raw[key].length < 10) state[key] = raw[key];
  if (PREDICTION_MODELS.some(model => model.id === raw.modelId)) state.modelId = raw.modelId;
  return state;
}

export function connectPredictor(root) {
  let state;
  try { state = readPredictorState(JSON.parse(localStorage.getItem(KEY) ?? '{}')); }
  catch { state = { ...defaults }; }
  let target = null;
  const form = root.querySelector('form');
  const slider = root.querySelector('[name=predictionSlider]');
  const bounds = goalTimeBounds(10);
  slider.min = bounds.minSeconds;
  slider.max = bounds.maxSeconds;
  root.querySelector('[name=modelId]').innerHTML = PREDICTION_MODELS.map(model => `<option value="${model.id}">${model.name}</option>`).join('');
  syncInputs();
  update();
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const field = event.target;
    if (field === slider) Object.assign(state, goalTimeFields(Number(slider.value)));
    else if (Object.hasOwn(state, field.name)) state[field.name] = field.value;
    else return;
    if (field === slider) syncInputs();
    update();
  });
  form.addEventListener('focusout', event => {
    if (['hours', 'seconds'].includes(event.target.name) && !event.target.value) {
      state[event.target.name] = '0';
      event.target.value = '0';
    }
  });
  form.addEventListener('click', event => {
    if (!event.target.closest('[data-prediction-example]')) return;
    Object.assign(state, goalTimeFields(3000));
    syncInputs();
    update();
  });
  function syncInputs() {
    for (const [key, value] of Object.entries(state)) form.querySelector(`[name="${key}"]`).value = value;
  }
  function update() {
    let predictions = null;
    let error = '';
    if (state.minutes.trim() || Number(state.hours) || Number(state.seconds)) {
      try {
        const seconds = readGoalSeconds(state);
        predictions = predictFrom10K(seconds, state.modelId);
        slider.value = seconds;
        slider.setAttribute('aria-valuetext', formatClock(seconds));
      } catch (failure) { error = failure.message; }
    }
    root.querySelector('#prediction-error').textContent = error;
    root.querySelector('#prediction-error').hidden = !error;
    root.querySelector('#prediction-empty').hidden = Boolean(predictions || error);
    const model = PREDICTION_MODELS.find(item => item.id === state.modelId);
    root.querySelector('#prediction-model-help').innerHTML = renderPredictionModel(model);
    root.querySelector('#prediction-results').innerHTML = renderPredictionTable(predictions, target, state.modelId);
    root.querySelector('#prediction-status').textContent = predictions ? `Equivalencias actualizadas desde tu 10K en ${formatClock(predictions[1].seconds)}. Modelo ${model.name}.` : error;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { /* Prediction remains usable when storage is unavailable. */ }
  }
  return { setGoal(value) { target = value; update(); } };
}
