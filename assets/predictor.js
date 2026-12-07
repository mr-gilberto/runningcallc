import { PREDICTION_MODELS, equivalentPerformances, calibratedExponent } from '../lib/training/predictions.js';
import { goalTimeBounds } from '../lib/training/pacing.js';
import { goalTimeFields, readGoalSeconds } from './goal-controls.js';
import { formatClock } from '../lib/training/format.js';
import { raceName, renderPredictionModel, renderPredictionTable } from './prediction-view.js';

const KEY = 'ritmo.predictor.v2';
const defaults = { distance: '10', customDistance: '7.5', hours: '0', minutes: '', seconds: '0', secondEnabled: false, secondDistance: '5', secondHours: '0', secondMinutes: '', secondSeconds: '0' };

export function readPredictorState(raw) {
  const state = { ...defaults };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  for (const key of Object.keys(defaults)) if (typeof raw[key] === 'string' && raw[key].length < 12) state[key] = raw[key];
  state.secondEnabled = raw.secondEnabled === true;
  if (!['3', '5', '10', '15', '21.0975', '42.195', 'custom'].includes(state.distance)) state.distance = '10';
  if (!['3', '5', '10', '15', '21.0975', '42.195'].includes(state.secondDistance)) state.secondDistance = '5';
  for (const key of ['hours', 'seconds', 'secondHours', 'secondSeconds']) if (!state[key].trim()) state[key] = '0';
  return state;
}

export function connectPredictor(root) {
  let state;
  try { state = readPredictorState(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('ritmo.predictor.v1') ?? '{}')); }
  catch { state = { ...defaults }; }
  const form = root.querySelector('form');
  const slider = root.querySelector('[name=predictionSlider]');
  root.querySelector('#prediction-model-help').innerHTML = PREDICTION_MODELS.map(model => `<h4>${model.name}</h4>${renderPredictionModel(model)}`).join('');
  syncInputs();
  update();
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const field = event.target;
    if (field === slider) Object.assign(state, goalTimeFields(Number(slider.value)));
    else if (Object.hasOwn(state, field.name)) state[field.name] = field.type === 'checkbox' ? field.checked : field.value;
    else return;
    if (field === slider) syncInputs();
    update();
  });
  form.addEventListener('focusout', event => {
    if (['hours', 'seconds', 'secondHours', 'secondSeconds'].includes(event.target.name) && !event.target.value) {
      state[event.target.name] = '0';
      event.target.value = '0';
      update();
    }
  });
  form.addEventListener('click', event => {
    if (!event.target.closest('[data-prediction-example]')) return;
    Object.assign(state, goalTimeFields(3000), { distance: '10' });
    syncInputs();
    update();
  });
  function syncInputs() {
    for (const [key, value] of Object.entries(state)) {
      const field = form.querySelector(`[name="${key}"]`);
      if (field.type === 'checkbox') field.checked = value;
      else field.value = value;
    }
  }
  function update() {
    const distanceKm = Number(state.distance === 'custom' ? state.customDistance : state.distance);
    const validDistance = Number.isFinite(distanceKm) && distanceKm >= 1.5 && distanceKm <= 42.195;
    root.querySelector('#prediction-custom-distance').hidden = state.distance !== 'custom';
    root.querySelector('#prediction-second-mark').hidden = !state.secondEnabled;
    slider.disabled = !validDistance;
    if (validDistance) {
      const bounds = goalTimeBounds(distanceKm);
      slider.min = bounds.minSeconds;
      slider.max = bounds.maxSeconds;
    }
    let predictions = null;
    let error = validDistance ? '' : 'Usa una distancia entre 1.5 y 42.195 km.';
    let personalError = '';
    let exponent = null;
    let performance = null;
    if (validDistance && (state.minutes.trim() || Number(state.hours) || Number(state.seconds))) {
      try {
        performance = { distanceKm, seconds: readGoalSeconds(state) };
        predictions = Object.fromEntries(PREDICTION_MODELS.map(model => [model.id, equivalentPerformances(performance, model.id)]));
        slider.value = performance.seconds;
        slider.setAttribute('aria-valuetext', formatClock(performance.seconds));
      } catch (failure) { error = failure.message; }
    }
    if (state.secondEnabled && predictions) {
      try {
        const second = { distanceKm: Number(state.secondDistance), seconds: readGoalSeconds({ hours: state.secondHours, minutes: state.secondMinutes, seconds: state.secondSeconds }) };
        exponent = calibratedExponent(performance, second);
        predictions.personal = equivalentPerformances(performance, 'personal', second);
      } catch (failure) { personalError = `Modelo personal: ${failure.message}`; }
    }
    root.querySelector('#prediction-error').textContent = error;
    root.querySelector('#prediction-error').hidden = !error;
    root.querySelector('#prediction-personal-error').textContent = personalError;
    root.querySelector('#prediction-personal-error').hidden = !personalError;
    root.querySelector('#prediction-factor').textContent = exponent ? `Según tus dos marcas, duplicar la distancia aumenta aproximadamente ${((2 ** (exponent - 1) - 1) * 100).toFixed(1)}% el tiempo por kilómetro. La curva pasa por ambos resultados.` : '';
    root.querySelector('#prediction-empty').hidden = Boolean(predictions || error);
    root.querySelector('#prediction-results').innerHTML = renderPredictionTable(predictions, { distanceKm, personal: state.secondEnabled });
    root.querySelector('#prediction-status').textContent = predictions ? `Equivalencias actualizadas desde ${raceName(distanceKm)} en ${formatClock(performance.seconds)}.` : error;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { /* Prediction remains usable when storage is unavailable. */ }
  }
}
