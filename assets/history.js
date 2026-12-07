import { loadHistory, recordHistory } from './preferences.js';
import { formatClock, formatKm } from '../lib/training/format.js';
import { getMethod } from '../lib/training/methods.js';
import { escapeHtml } from './views.js';

export function connectHistory(container, restore) {
  let pending = null;
  let timer;
  const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Mexico_City' });
  function render() {
    const history = loadHistory();
    container.innerHTML = history.length ? `<ol>${history.map(row => `<li><div><strong>${formatKm(Number(row.preferences.distance))} km · ${formatClock(row.summary.goalSeconds)}</strong><span>${getMethod(row.preferences.methodId).name} · ${row.preferences.daysPerWeek} días · ${formatKm(row.summary.weeklyKm)} km/sem</span><time datetime="${new Date(row.createdAt).toISOString()}">${dateFormat.format(new Date(row.createdAt))}</time></div><button type="button" data-restore-history="${escapeHtml(row.id)}" aria-label="Recuperar ${formatKm(Number(row.preferences.distance))} km en ${formatClock(row.summary.goalSeconds)}, método ${getMethod(row.preferences.methodId).name}">Recuperar</button></li>`).join('')}</ol>` : '<p class="field-help">Tus ajustes aparecerán aquí cuando cambies el objetivo o el plan.</p>';
  }
  function flush() {
    if (!pending) return;
    recordHistory(pending.preferences, pending.summary);
    pending = null;
    render();
  }
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-restore-history]');
    if (!button) return;
    // Persist the latest change before moving back to an earlier configuration.
    clearTimeout(timer);
    flush();
    const row = loadHistory().find(entry => entry.id === button.dataset.restoreHistory);
    if (row) restore(row.preferences);
  });
  window.addEventListener('pagehide', flush);
  render();
  return {
    track(preferences, summary) {
      pending = { preferences: { ...preferences }, summary: { ...summary } };
      clearTimeout(timer);
      timer = setTimeout(flush, 700);
    }
  };
}
