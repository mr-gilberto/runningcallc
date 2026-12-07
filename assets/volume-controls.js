import { getVolumeLevels, selectVolumeLevel } from '../lib/training/volume-levels.js';
import { escapeHtml } from './view-helpers.js';

export function renderVolumeControls(controls, preferences, volume) {
  const automatic = preferences.volumeMode === 'method';
  const levels = getVolumeLevels(preferences.methodId, Number(preferences.distance));
  const selected = selectVolumeLevel(preferences.methodId, Number(preferences.distance), preferences.volumeLevel);
  const field = controls.querySelector('[name=weeklyKm]');
  field.readOnly = automatic;
  field.value = automatic ? volume.weeklyKm : preferences.weeklyKm;
  const selector = controls.querySelector('[name=volumeLevel]');
  const key = `${preferences.methodId}-${preferences.distance}`;
  if (selector.dataset.profile !== key) {
    selector.innerHTML = levels.map(level => `<option value="${level.id}">${escapeHtml(level.name)}</option>`).join('');
    selector.dataset.profile = key;
  }
  if (selected) selector.value = selected.id;
  document.getElementById('volume-level-field').hidden = !levels.length;
  document.getElementById('volume-level-help').textContent = selected?.description ?? '';
  document.getElementById('volume-reference').innerHTML = automatic ? `<strong>${escapeHtml(volume.label)}</strong><p>${escapeHtml(volume.explanation)}</p><a href="${escapeHtml(volume.source.url)}" target="_blank" rel="noreferrer">Ver cómo lo define el autor</a>` : '<p>Kilómetros personalizados. Cambia a «Referencia del autor o estimación» para recuperar el volumen automático.</p>';
  document.getElementById('days-help').textContent = preferences.daysPerWeek === '6'
    ? preferences.methodId === 'mcmillan' && automatic && volume.attribution === 'derived'
      ? 'Miércoles suave y domingo libre. En McMillan, añadir un día aumenta la referencia calculada por duración; revisa los kilómetros antes de elegir.'
      : 'Miércoles suave y domingo libre. Se reparte el mismo volumen entre seis días.'
    : 'Miércoles y domingo de descanso.';
}
