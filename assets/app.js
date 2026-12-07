import { METHODS, getMethod } from '../lib/training/methods.js';
import { createCalculator } from '../lib/training/calculator.js';
import { createPreparation, recommendedPreparationWeeks } from '../lib/training/preparation.js';
import { formatPace } from '../lib/training/format.js';
import { loadNavigation, loadPreferences, saveNavigation, savePreferences } from './preferences.js';
import { connectHistory } from './history.js';
import { getVolumeReference } from '../lib/training/volume.js';
import { connectTabs, tabButton } from './tabs.js';
import { connectGoalControls, goalTimeFields, readGoalSeconds } from './goal-controls.js';
import { escapeHtml, renderError, renderMethodExplanation, renderPaces, renderPreparation } from './views.js';
import { renderGoalEquivalents } from './prediction-view.js';
import { equivalentPerformances } from '../lib/training/predictions.js';
import { connectPredictor } from './predictor.js';
import { connectWorkspace } from './workspace.js';

const preferences = loadPreferences();
const navigation = loadNavigation();
const results = document.getElementById('results');
const controls = document.querySelector('.controls-column');
let calculator;
let preparation;
let goalError = '';
let planError = '';
const predictor = connectPredictor(document.getElementById('tool-panel-predictor'));
connectWorkspace(document.querySelector('.ritmo-app'));

document.getElementById('method-options').insertAdjacentHTML('beforeend', METHODS.map(method => `<label class="method-option"><input type="radio" name="methodId" value="${method.id}"><span class="method-name">${method.name}</span><span class="method-short">${method.summary}</span></label>`).join(''));
document.getElementById('method-count').textContent = String(METHODS.length);
const goalControls = connectGoalControls(controls, preferences, seconds => {
  Object.assign(preferences, goalTimeFields(seconds));
  for (const key of ['hours', 'minutes', 'seconds']) controls.querySelector(`[name="${key}"]`).value = preferences[key];
  recalculate();
});
const history = connectHistory(document.getElementById('history-list'), saved => {
  Object.assign(preferences, saved);
  syncInputs();
  recalculate();
  document.getElementById('update-status').textContent = 'Ajuste recuperado del historial.';
});
syncInputs();
recalculate();

controls.addEventListener('input', event => {
  const field = event.target;
  if (!Object.hasOwn(preferences, field.name)) return;
  if (field.name === 'volumeMode' && field.value === 'manual' && !preferences.weeklyKm.trim()) preferences.weeklyKm = controls.querySelector('[name=weeklyKm]').value;
  preferences[field.name] = ['hours', 'minutes', 'seconds'].includes(field.name) && field.value === '' ? '0' : field.value;
  if (field.name === 'distance') syncWeeks();
  recalculate();
});
controls.addEventListener('focusout', event => {
  if (['hours', 'minutes', 'seconds'].includes(event.target.name) && !event.target.value) event.target.value = '0';
});
controls.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.preset) {
    Object.assign(preferences, button.dataset.preset === 'half' ? { distance: '21.0975', hours: '1', minutes: '29', seconds: '00' } : { distance: '10', hours: '0', minutes: '50', seconds: '00' });
    preferences.weeks = null;
  } else if (button.id === 'recommended-weeks') preferences.weeks = null;
  else if (button.id === 'clear-fitness') preferences.fitnessMinutes = '';
  else return;
  syncInputs();
  recalculate();
});
connectTabs(results, (group, value) => { navigation[group] = value; saveNavigation(navigation); renderResults(); });

function readNumber(value, label, min, max, integer = true) {
  const number = Number(value);
  if (value === null || !String(value).trim() || !Number.isFinite(number) || number < min || number > max || integer && !Number.isInteger(number)) throw new Error(`${label}: introduce un valor entre ${min} y ${max}.`);
  return number;
}
function syncInputs() {
  for (const field of controls.querySelectorAll('input[name], select[name]')) {
    if (field.type === 'radio') field.checked = field.value === preferences[field.name];
    else if (field.name !== 'weeks') field.value = preferences[field.name];
  }
  syncWeeks();
}
function syncWeeks() {
  const recommended = recommendedPreparationWeeks(Number(preferences.distance));
  controls.querySelector('[name="weeks"]').value = preferences.weeks ?? recommended;
  document.getElementById('weeks-help').textContent = `Referencia: ${recommended} semanas para quien ya entrena. Puedes cambiarla.`;
}
function recalculate() {
  calculator = null;
  preparation = null;
  goalError = '';
  planError = '';
  const method = getMethod(preferences.methodId);
  const volume = getVolumeReference(preferences.methodId, Number(preferences.distance));
  const automaticVolume = preferences.volumeMode === 'method';
  const weeklyField = controls.querySelector('[name="weeklyKm"]');
  weeklyField.readOnly = automaticVolume;
  if (automaticVolume) weeklyField.value = volume.weeklyKm;
  else weeklyField.value = preferences.weeklyKm;
  document.getElementById('volume-reference').innerHTML = automaticVolume ? `<strong>${escapeHtml(volume.label)}</strong><p>${escapeHtml(volume.explanation)}</p><a href="${escapeHtml(volume.source.url)}" target="_blank" rel="noreferrer">Ver referencia</a>` : '<p>Kilómetros personalizados. Cambia a «Referencia del método» para recuperar el volumen automático.</p>';
  document.getElementById('days-help').textContent = preferences.daysPerWeek === '6' ? 'Miércoles de recuperación suave; domingo libre. Se reparte el mismo volumen entre seis días.' : 'Miércoles y domingo de descanso.';
  try {
    const input = {
      distanceKm: Number(preferences.distance), methodId: preferences.methodId,
      goalSeconds: readGoalSeconds(preferences),
    };
    if (preferences.fitnessMinutes.trim()) input.fitness = { distanceKm: Number(preferences.fitnessDistance), seconds: readNumber(preferences.fitnessMinutes, 'Minutos de tu marca', 0, 1440) * 60 + readNumber(preferences.fitnessSeconds, 'Segundos de tu marca', 0, 59) };
    calculator = createCalculator(input);
    try {
      preparation = createPreparation({ ...input, weeklyKm: automaticVolume ? volume.weeklyKm : readNumber(preferences.weeklyKm, 'Kilómetros semanales', 8, 250, false), daysPerWeek: Number(preferences.daysPerWeek), weeks: preferences.weeks === null ? undefined : readNumber(preferences.weeks, 'Semanas de preparación', 4, 24) });
      navigation.week = String(Math.min(Number(navigation.week), preparation.weeks.length));
    } catch (error) { planError = error.message; }
  } catch (error) { goalError = error.message; }
  goalControls.sync();
  let goalTarget = null;
  try {
    const target = { distanceKm: Number(preferences.distance), seconds: readGoalSeconds(preferences) };
    equivalentPerformances(target);
    goalTarget = target;
  } catch { /* Invalid goals never block the independent 10K predictor. */ }
  document.getElementById('goal-equivalents').innerHTML = renderGoalEquivalents(goalTarget);
  predictor.setGoal(goalTarget);
  const description = document.getElementById('method-description');
  if (description.dataset.method !== `${method.id}-${preferences.daysPerWeek}`) {
    description.innerHTML = renderMethodExplanation(method, Number(preferences.daysPerWeek));
    description.dataset.method = `${method.id}-${preferences.daysPerWeek}`;
  }
  for (const label of controls.querySelectorAll('.method-option')) label.classList.toggle('selected', label.querySelector('input').checked);
  document.getElementById('clear-fitness').hidden = !preferences.fitnessMinutes;
  document.getElementById('sources').innerHTML = `<p>Esta preparación propia adapta principios de ${method.author} a tus ${preferences.daysPerWeek} días. No es un plan oficial ni una reproducción de sus tablas.</p><ul>${method.sources.map(source => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${source.title}</a></li>`).join('')}</ul>`;
  document.getElementById('update-status').textContent = calculator ? `Ritmos actualizados. Método ${method.name}. Ritmo objetivo ${formatPace(calculator.target.pace)}.` : goalError;
  document.getElementById('storage-status').textContent = savePreferences(preferences) ? 'Ajustes guardados en este navegador. El historial permite recuperar cambios anteriores.' : 'Este navegador no permite guardar los ajustes. Puedes seguir calculando mientras mantengas la página abierta.';
  saveNavigation(navigation);
  if (calculator && preparation) history.track(preferences, { goalSeconds: calculator.target.seconds, weeklyKm: automaticVolume ? volume.weeklyKm : Number(preferences.weeklyKm) });
  renderResults();
}
function renderResults() {
  const body = goalError ? renderError('Falta ajustar un dato del objetivo', goalError) : navigation.main === 'paces' ? renderPaces(calculator, navigation.pace) : planError ? `${renderError('Falta ajustar un dato del plan', planError)}<p class="field-help">La calculadora sigue disponible en Ritmos.</p>` : renderPreparation(preparation, Number(navigation.week));
  results.innerHTML = `<div class="results-tabs"><div class="primary-tabs-list" role="tablist" aria-label="Ver ritmos o plan">${tabButton('main', 'paces', 'Ritmos', navigation.main === 'paces', 'primary-tab')}${tabButton('main', 'plan', 'Mi plan', navigation.main === 'plan', 'primary-tab')}</div><div class="main-tab-panel" id="main-panel" role="tabpanel" aria-labelledby="main-tab-${navigation.main}" tabindex="0">${body}</div></div>`;
}
