import { loadTrainingLog, upsertTrainingRecord, summarizeTrainingLog } from './training-log.js';
import { formatClock, formatKm, formatPace, formatDuration } from '../lib/training/format.js';
import { escapeHtml } from './view-helpers.js';

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function connectActivity(root, { getPlan, onChange, onUseRace }) {
  const dialog = root.querySelector('#session-dialog');
  const form = root.querySelector('#session-form');
  const output = root.querySelector('#progress-results');
  const filter = root.querySelector('#progress-filter');
  let selected = null;
  const field = name => form.elements.namedItem(name);
  const close = () => { dialog.close(); selected = null; };
  root.addEventListener('click', event => {
    const recordButton = event.target.closest('[data-record-session]');
    if (recordButton) {
      const plan = getPlan();
      const week = Number(recordButton.dataset.week), day = Number(recordButton.dataset.recordSession);
      const session = plan?.weeks[week - 1]?.days[day];
      if (!session || !plan.planId) return;
      const saved = loadTrainingLog().records.find(record => record.planId === plan.planId && record.week === week && record.day === day);
      selected = { planId: plan.planId, week, day, session };
      form.reset();
      field('status').value = saved?.status ?? 'completed';
      field('actualKm').value = saved?.actualKm ?? '';
      field('actualMinutes').value = saved?.actualSeconds ? Number((saved.actualSeconds / 60).toFixed(4)) : '';
      field('rpe').value = saved?.rpe ?? '';
      field('notes').value = saved?.notes ?? '';
      field('date').value = saved?.date ?? new Date().toLocaleDateString('en-CA');
      root.querySelector('#session-planned').textContent = `Semana ${week} · ${DAYS[day]} · ${session.title}. Previsto: ${formatKm(session.distanceKm)} km en ${formatDuration(session.durationSeconds)}.`;
      root.querySelector('#session-error').hidden = true;
      syncStatus();
      dialog.showModal();
    }
    if (event.target.closest('[data-close-session]')) close();
    if (event.target.closest('[data-use-planned]') && selected) {
      field('actualKm').value = Number(selected.session.distanceKm.toFixed(2));
      field('actualMinutes').value = Number((selected.session.durationSeconds / 60).toFixed(4));
    }
    const raceButton = event.target.closest('[data-use-race]');
    if (raceButton) {
      const record = loadTrainingLog().records.find(item => item.id === raceButton.dataset.useRace);
      if (record && record.status === 'completed' && record.planned.type === 'race') onUseRace(record);
    }
  });
  form.addEventListener('change', event => { if (event.target.name === 'status') syncStatus(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!selected) return;
    const skipped = field('status').value === 'skipped';
    const result = upsertTrainingRecord({ planId: selected.planId, week: selected.week, day: selected.day, planned: selected.session,
      date: field('date').value, status: field('status').value,
      actualKm: skipped ? null : field('actualKm').value.trim() ? Number(field('actualKm').value) : NaN,
      actualSeconds: skipped ? null : field('actualMinutes').value.trim() ? Math.round(Number(field('actualMinutes').value) * 60) : NaN,
      rpe: skipped || !field('rpe').value ? null : Number(field('rpe').value), notes: field('notes').value });
    if (!result.ok) {
      root.querySelector('#session-error').textContent = result.error;
      root.querySelector('#session-error').hidden = false;
      return;
    }
    close(); render(); onChange();
    root.querySelector('#update-status').textContent = 'Entrenamiento guardado. Tu historial se conserva aunque cambies de meta.';
  });
  filter.addEventListener('change', render);
  function syncStatus() {
    const skipped = field('status').value === 'skipped';
    for (const name of ['actualKm', 'actualMinutes', 'rpe']) field(name).disabled = skipped;
    form.querySelector('[data-use-planned]').hidden = skipped;
  }
  function render() {
    const loaded = loadTrainingLog();
    if (loaded.error) { output.innerHTML = `<p class="prediction-error">${escapeHtml(loaded.error)}</p>`; return; }
    const planId = filter.value === 'current' ? getPlan()?.planId : undefined;
    const records = filter.value === 'current' && !planId ? [] : loaded.records.filter(record => !planId || record.planId === planId);
    const totals = summarizeTrainingLog(records);
    const weekly = new Map();
    for (const record of records.filter(record => record.status === 'completed')) {
      const date = new Date(`${record.date}T12:00:00Z`);
      date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
      const monday = date.toISOString().slice(0, 10);
      weekly.set(monday, (weekly.get(monday) ?? 0) + record.actualKm);
    }
    const weeks = [...weekly.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const max = Math.max(1, ...weeks.map(([, km]) => km));
    output.innerHTML = `<div class="progress-summary"><article><span>Sesiones completadas</span><strong>${totals.completedCount}</strong></article><article><span>Kilómetros realizados</span><strong>${formatKm(totals.actualKm)} km</strong></article><article><span>Tiempo realizado</span><strong>${totals.actualSeconds ? formatDuration(totals.actualSeconds) : '0 min'}</strong></article><article><span>Carga registrada*</span><strong>${Math.round(totals.rpeLoad)}</strong></article></div><p class="field-help">* Minutos × esfuerzo percibido en ${totals.rpeSessionsCount} sesiones con ese dato. Es un resumen de actividad, no un diagnóstico de recuperación ni de riesgo de lesión. Omitidas: ${totals.skippedCount}.</p>${weeks.length ? `<h3 class="progress-subtitle">Volumen realizado por semana</h3><div class="volume-chart">${weeks.map(([date, km]) => `<div class="volume-bar"><span>Desde ${date}</span><meter min="0" max="${max}" value="${km}" aria-label="${formatKm(km)} kilómetros en la semana del ${date}"></meter><strong>${formatKm(km)} km</strong></div>`).join('')}</div>` : ''}<h3 class="progress-subtitle">Entrenamientos registrados</h3>${records.length ? `<div class="activity-list">${records.map(record => `<article class="activity-card"><div><span class="field-help">${record.date} · Semana ${record.week} · ${DAYS[record.day]}</span><h4>${escapeHtml(record.planned.title)}</h4><p>${record.status === 'completed' ? `${formatKm(record.actualKm)} km · ${formatClock(record.actualSeconds)}${record.actualKm > 0 ? ` · ${formatPace(record.actualSeconds / record.actualKm)}` : ''}` : 'No realizado'}</p><p class="field-help">Previsto: ${formatKm(record.planned.distanceKm)} km · ${formatDuration(record.planned.durationSeconds)}${record.rpe ? ` · Esfuerzo: ${record.rpe}/10` : ''}</p>${record.notes ? `<p class="activity-note">${escapeHtml(record.notes)}</p>` : ''}</div>${record.status === 'completed' && record.planned.type === 'race' && [5, 10, 21.0975, 42.195].includes(record.planned.distanceKm) ? `<button type="button" class="text-button" data-use-race="${record.id}">Usar esta carrera para actualizar mis ritmos</button>` : ''}</article>`).join('')}</div>` : '<p class="empty-state">Todavía no hay sesiones en esta vista. Abre Mi plan y pulsa Registrar en el día que completaste. Puedes consultar planes anteriores en «Todos mis planes».</p>'}`;
  }
  return { render };
}
