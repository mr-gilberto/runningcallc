import { PREDICTION_MODELS, equivalentPerformances, validatePerformance } from '../lib/training/predictions.js';
import { goalTimeBounds } from '../lib/training/pacing.js';
import { goalTimeFields, readGoalSeconds } from './goal-controls.js';
import { formatClock } from '../lib/training/format.js';
import { raceName, renderPredictionTable } from './prediction-view.js';
import { forecastRaces } from '../lib/training/forecast.js';
import { renderForecast, forecastModelHelp } from './forecast-view.js';

const KEY = 'ritmo.predictor.v3';
const defaults = { distance: '10', customDistance: '7.5', hours: '0', minutes: '', seconds: '0', secondEnabled: false, secondDistance: '5', secondHours: '0', secondMinutes: '', secondSeconds: '0', raceDate: '', secondDate: '', weeklyKm: '', sex: '', model: 'auto' };

export function readPredictorState(raw) {
  const state = { ...defaults };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  for (const key of Object.keys(defaults)) if (typeof raw[key] === 'string' && raw[key].length < 40) state[key] = raw[key];
  state.secondEnabled = raw.secondEnabled === true;
  if (!['auto', 'vickers1', 'vickers2', 'valencia'].includes(state.model)) state.model = 'auto';
  if (!['', 'female', 'male'].includes(state.sex)) state.sex = '';
  if (!['3', '5', '10', '15', '21.0975', '42.195', 'custom'].includes(state.distance)) state.distance = '10';
  if (!['3', '5', '10', '15', '21.0975', '42.195'].includes(state.secondDistance)) state.secondDistance = '5';
  for (const key of ['hours', 'seconds', 'secondHours', 'secondSeconds']) if (!state[key].trim()) state[key] = '0';
  return state;
}

export function connectPredictor(root) {
  let state;
  try { state = readPredictorState(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('ritmo.predictor.v2') ?? localStorage.getItem('ritmo.predictor.v1') ?? '{}')); }
  catch { state = { ...defaults }; }
  const form = root.querySelector('form');
  const slider = root.querySelector('[name=predictionSlider]');
  root.querySelector('#prediction-model-help').innerHTML = forecastModelHelp;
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
      if (!field) continue;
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
    let forecast = null;
    let forecastInput = null;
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
        validatePerformance(second);
        if (second.distanceKm === performance.distanceKm) throw new Error('Usa una segunda distancia distinta. Las estimaciones de la marca principal siguen disponibles.');
        if (state.secondDate) forecastRaces({ performance: second, raceDate: state.secondDate });
        state._second = second;
      } catch (failure) { personalError = failure.message; }
    }
    if (performance && predictions) {
      try {
        forecastInput = { performance, secondPerformance: state.secondEnabled && !personalError ? state._second : undefined, raceDate: state.raceDate, secondDate: state.secondDate, weeklyKm: state.weeklyKm.trim() ? Number(state.weeklyKm) : undefined, sex: state.sex, model: state.model };
        forecast = forecastRaces(forecastInput);
      } catch (failure) { error = failure.message; }
    }
    delete state._second;

    root.querySelector('#prediction-error').textContent = error;
    root.querySelector('#prediction-error').hidden = !error;
    root.querySelector('#prediction-personal-error').textContent = personalError;
    root.querySelector('#prediction-personal-error').hidden = !personalError;
    root.querySelector('#prediction-empty').hidden = Boolean(predictions || error);
    root.querySelector('#prediction-results').innerHTML = renderForecast(error ? null : forecast);
    root.querySelector('#prediction-equivalences').innerHTML = renderPredictionTable(predictions, { distanceKm });
    root.dispatchEvent(new CustomEvent('forecast-updated', { detail: error ? null : {forecast, input: forecastInput} }));
    root.querySelector('#prediction-status').textContent = predictions ? `Resultados actualizados desde ${raceName(distanceKm)} en ${formatClock(performance.seconds)}.` : error;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { root.querySelector('#prediction-error').textContent = [error, 'El navegador no permite guardar estos datos; puedes seguir calculando.'].filter(Boolean).join(' '); root.querySelector('#prediction-error').hidden = false; }
  }
}
