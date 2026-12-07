import { METHODS, getMethod } from '../lib/training/methods.js';
import { createCalculator } from '../lib/training/calculator.js';
import { createPreparation, recommendedPreparationWeeks } from '../lib/training/preparation.js';
import { formatPace } from '../lib/training/format.js';
import { loadNavigation, loadPreferences, saveNavigation, savePreferences } from './preferences.js';
import { connectHistory } from './history.js';
import { getVolumeReference, startingVolume } from '../lib/training/volume.js';
import { connectTabs, tabButton } from './tabs.js';
import { connectGoalControls, goalTimeFields, readGoalSeconds } from './goal-controls.js';
import { escapeHtml, renderError, renderMethodExplanation, renderPaces, renderPreparation } from './views.js';
import { renderGoalEquivalents } from './prediction-view.js';
import { equivalentPerformances } from '../lib/training/predictions.js';
import { connectPredictor } from './predictor.js';
import { connectWorkspace } from './workspace.js';
import { renderVolumeControls } from './volume-controls.js';
import { getPlanId, loadTrainingLog } from './training-log.js';
import { connectActivity } from './activity.js';
import { connectTimerDialog } from './interval-timer.js';
import { connectResearchTools } from './research-tools.js';
import { exportBackup, importBackup } from './backup.js';
import { planCsv, planIcs, downloadText } from './plan-export.js';
import { connectOffline } from './offline.js';
import { readTrainingFitness } from './fitness-input.js';

const preferences = loadPreferences();
const navigation = loadNavigation();
const results = document.getElementById('results');
const controls = document.querySelector('.controls-column');
let calculator;
let preparation;
let goalError = '';
let planError = '';
let fitnessError = '';
const root = document.querySelector('.ritmo-app');
const research = connectResearchTools(document.getElementById('research-tools'));
document.getElementById('tool-panel-predictor').addEventListener('forecast-updated', event => research.setForecast(event.detail));
const timer = connectTimerDialog(document.getElementById('timer-dialog'));
const activity = connectActivity(root, { getPlan: () => preparation, onChange: () => renderResults(), onUseRace: record => {
  preferences.fitnessDistance = String(record.planned.distanceKm);
  preferences.fitnessMinutes = String(Math.floor(record.actualSeconds / 60));
  preferences.fitnessSeconds = String(record.actualSeconds % 60);
  preferences.fitnessDate = record.date;
  syncInputs(); recalculate();
  document.getElementById('update-status').textContent = 'Marca de carrera aplicada. Los entrenamientos anteriores se conservan en Todos mis planes.';
} });
connectPredictor(document.getElementById('tool-panel-predictor'));
connectWorkspace(root);
connectOffline(root);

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
  if (field.name === 'distance' || field.name === 'methodId') syncWeeks();
  recalculate();
});
controls.addEventListener('focusout', event => {
  if (['hours', 'minutes', 'seconds', 'fitnessSeconds'].includes(event.target.name) && !event.target.value) event.target.value = '0';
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
  const recommended = recommendedPreparationWeeks(Number(preferences.distance), preferences.methodId);
  controls.querySelector('[name="weeks"]').value = preferences.weeks ?? recommended;
  document.getElementById('weeks-help').textContent = `Referencia: ${recommended} semanas para quien ya entrena. Puedes cambiarla.`;
}
function recalculate() {
  document.getElementById('plan-print')?.remove();
  calculator = null;
  preparation = null;
  goalError = '';
  planError = '';
  fitnessError = '';
  const method = getMethod(preferences.methodId);
  const volumeOptions = { levelId: preferences.volumeLevel, daysPerWeek: Number(preferences.daysPerWeek) };
  let volume = getVolumeReference(preferences.methodId, Number(preferences.distance), volumeOptions);
  const automaticVolume = preferences.volumeMode === 'method';
  try {
    const input = {
      distanceKm: Number(preferences.distance), methodId: preferences.methodId,
      goalSeconds: readGoalSeconds(preferences),
    };
    if (preferences.fitnessMinutes.trim()) {
      try {
        input.fitness = readTrainingFitness(preferences);
      } catch (error) { fitnessError = error.message; throw error; }
    }
    if (preferences.currentWeeklyKm.trim()) {
      try { input.currentWeeklyKm = readNumber(preferences.currentWeeklyKm, 'Kilómetros que ya corres', 8, 250, false); }
      catch (error) { planError = error.message; }
    }
    calculator = createCalculator(input);
    volume = getVolumeReference(preferences.methodId, Number(preferences.distance), { ...volumeOptions, paces: calculator.paces, paceBasis: calculator.paceBasis, currentWeeklyKm: input.currentWeeklyKm });
    try {
      if (planError) throw new Error(planError);
      const proposed = automaticVolume ? volume.weeklyKm : readNumber(preferences.weeklyKm, 'Kilómetros semanales', 8, 250, false);
      const actual = input.currentWeeklyKm;
      const start = startingVolume(proposed, actual);
      const weeks = preferences.weeks === null ? recommendedPreparationWeeks(input.distanceKm, input.methodId) : readNumber(preferences.weeks, 'Semanas de preparación', 4, 24);
      const planInput = { ...input, weeklyKm: start.weeklyKm, daysPerWeek: Number(preferences.daysPerWeek), weeks };
      preparation = createPreparation(planInput);
      preparation.planId = getPlanId(planInput);
      if (start.limited) preparation.alerts.unshift(`La referencia es ${proposed} km/semana. El plan empieza desde tus ${actual} km realizados, sin saltar directamente a ese volumen.`);
      if (actual === undefined) preparation.alerts.unshift('Falta tu volumen realmente realizado. La base seleccionada es una referencia; comprueba que ya la toleras.');
      if (preferences.fitnessDate && input.fitness && (Date.now() - Date.parse(`${preferences.fitnessDate}T12:00:00`)) / 86400000 > 180) preparation.alerts.unshift('Tu marca tiene más de seis meses. Actualízala si ya no refleja tu condición actual.');
      navigation.week = String(Math.min(Number(navigation.week), preparation.weeks.length));
    } catch (error) { planError = error.message; }
  } catch (error) { goalError = error.message; }
  renderVolumeControls(controls, preferences, volume);
  document.getElementById('fitness-error').textContent = fitnessError;
  document.getElementById('fitness-error').hidden = !fitnessError;
  goalControls.sync();
  let goalTarget = null;
  try {
    const target = { distanceKm: Number(preferences.distance), seconds: readGoalSeconds(preferences) };
    equivalentPerformances(target);
    goalTarget = target;
  } catch { /* Invalid goals never block the independent 10K predictor. */ }
  document.getElementById('goal-equivalents').innerHTML = renderGoalEquivalents(goalTarget);
  const description = document.getElementById('method-description');
  if (description.dataset.method !== `${method.id}-${preferences.daysPerWeek}`) {
    description.innerHTML = renderMethodExplanation(method, Number(preferences.daysPerWeek));
    description.dataset.method = `${method.id}-${preferences.daysPerWeek}`;
  }
  for (const label of controls.querySelectorAll('.method-option')) label.classList.toggle('selected', label.querySelector('input').checked);
  document.getElementById('clear-fitness').hidden = !preferences.fitnessMinutes;
  document.getElementById('sources').innerHTML = `<p>${method.id === 'ritmo' ? 'Ritmo es un método propio informado por evidencia. Las decisiones concretas del generador y sus límites están documentados; no se ha validado su eficacia deportiva en un ensayo propio.' : `Esta preparación propia adapta principios de ${method.author} a tus ${preferences.daysPerWeek} días. No es un plan oficial ni una reproducción de sus tablas.`}</p><ul>${method.sources.map(source => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.title)}</a></li>`).join('')}</ul>`;
  document.getElementById('update-status').textContent = calculator ? `Ritmos actualizados. Método ${method.name}. Ritmo objetivo ${formatPace(calculator.target.pace)}.` : goalError;
  document.getElementById('storage-status').textContent = savePreferences(preferences) ? 'Ajustes guardados en este navegador. El historial permite recuperar cambios anteriores.' : 'Este navegador no permite guardar los ajustes. Puedes seguir calculando mientras mantengas la página abierta.';
  saveNavigation(navigation);
  if (calculator && preparation) history.track(preferences, { goalSeconds: calculator.target.seconds, weeklyKm: preparation.weeks[0].totalKm });
  renderResults();
  activity.render();
}
function renderResults() {
  const records = preparation ? loadTrainingLog().records.filter(record => record.planId === preparation.planId) : [];
  const body = goalError ? renderError(fitnessError ? 'Revisa tu marca actual' : 'Falta ajustar un dato del objetivo', goalError) : navigation.main === 'paces' ? renderPaces(preparation ?? calculator, navigation.pace, Number(navigation.week), preparation?.weeks[Number(navigation.week) - 1]?.phase === 'race', preparation?.weeks[Number(navigation.week) - 1] ?? null, records) : planError ? `${renderError('Falta ajustar un dato del plan', planError)}<p class="field-help">La calculadora sigue disponible en Ritmos.</p>` : renderPreparation(preparation, Number(navigation.week), records);
  results.innerHTML = `<div class="results-tabs"><div class="primary-tabs-list" role="tablist" aria-label="Ver ritmos o plan">${tabButton('main', 'paces', 'Ritmos', navigation.main === 'paces', 'primary-tab')}${tabButton('main', 'plan', 'Mi plan', navigation.main === 'plan', 'primary-tab')}</div><div class="main-tab-panel" id="main-panel" role="tabpanel" aria-labelledby="main-tab-${navigation.main}" tabindex="0">${body}</div></div>`;
}

root.addEventListener('click', event => {
  const timerButton = event.target.closest('[data-start-timer]');
  if (timerButton && preparation) timer.open(preparation.weeks[Number(timerButton.dataset.week) - 1].days[Number(timerButton.dataset.startTimer)]);
  const exportButton = event.target.closest('[data-export-plan]');
  if (exportButton && preparation) {
    const status = root.querySelector('#export-plan-status');
    try {
      if (exportButton.dataset.exportPlan === 'csv') downloadText('ritmo-plan.csv', planCsv(preparation), 'text/csv;charset=utf-8');
      if (exportButton.dataset.exportPlan === 'ics') downloadText('ritmo-calendario.ics', planIcs(preparation, root.querySelector('#export-start-date').value), 'text/calendar;charset=utf-8');
      if (exportButton.dataset.exportPlan === 'print') {
        document.getElementById('plan-print')?.remove();
        const printable = document.createElement('div'); printable.id = 'plan-print';
        printable.innerHTML = `<h1>Ritmo · ${preparation.method.name}</h1><p>Preparación adaptada · ${preparation.weeks.length} semanas · ${preparation.daysPerWeek} días</p>${preparation.weeks.map(week => renderPreparation(preparation, week.number)).join('')}`;
        document.body.append(printable); window.print();
      }
      status.textContent = 'Exportación preparada.';
    } catch (error) { status.textContent = error.message; }
  }
});
window.addEventListener('afterprint', () => document.getElementById('plan-print')?.remove());
document.getElementById('backup-export').addEventListener('click', () => {
  try { downloadText('ritmo-respaldo.json', exportBackup(), 'application/json'); document.getElementById('data-status').textContent = 'Respaldo preparado con ajustes, predictor y sesiones.'; }
  catch (error) { document.getElementById('data-status').textContent = error.message; }
});
document.getElementById('backup-import').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 8000000) throw new Error('El respaldo supera 8 MB.');
    importBackup(await file.text());
    window.location.reload();
  } catch (error) { document.getElementById('data-status').textContent = error.message; event.target.value = ''; }
});
