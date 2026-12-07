import { goalTimeBounds } from '../lib/training/pacing.js';
import { formatClock } from '../lib/training/format.js';

export function readGoalSeconds(fields) {
  return [['hours', 'Horas', 23, 3600], ['minutes', 'Minutos', 59, 60], ['seconds', 'Segundos', 59, 1]].reduce((total, [key, label, max, multiplier]) => {
    const text = String(fields[key] ?? '').trim();
    const number = text ? Number(text) : 0;
    if (!Number.isInteger(number) || number < 0 || number > max) throw new Error(`${label}: introduce un valor entre 0 y ${max}.`);
    return total + number * multiplier;
  }, 0);
}

export function goalTimeFields(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds >= 86400) throw new Error('El tiempo debe estar entre 0 y 24 horas.');
  const total = Math.round(seconds);
  return { hours: String(Math.floor(total / 3600)), minutes: String(Math.floor(total % 3600 / 60)).padStart(2, '0'), seconds: String(total % 60).padStart(2, '0') };
}

export function goalSecondsAtPace(distanceKm, paceSeconds) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || !Number.isFinite(paceSeconds) || paceSeconds <= 0) throw new Error('Introduce una distancia y un ritmo válidos.');
  return Math.round(distanceKm * paceSeconds);
}

export function connectGoalControls(container, preferences, onGoalSeconds) {
  const time = container.querySelector('#goal-time-range');
  const pace = container.querySelector('#goal-pace-range');
  const clamp = (seconds, bounds) => Math.min(bounds.maxSeconds, Math.max(bounds.minSeconds, seconds));
  const current = () => { try { return readGoalSeconds(preferences); } catch { return NaN; } };
  const commit = seconds => onGoalSeconds(clamp(seconds, goalTimeBounds(Number(preferences.distance))));
  time.addEventListener('input', () => commit(Number(time.value)));
  pace.addEventListener('input', () => commit(goalSecondsAtPace(Number(preferences.distance), Number(pace.value))));
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-goal-adjust]');
    if (!button) return;
    const seconds = current();
    const bounds = goalTimeBounds(Number(preferences.distance));
    const base = Number.isFinite(seconds) && seconds > 0 ? seconds : bounds.minSeconds;
    const delta = Number(button.dataset.step);
    commit(button.dataset.goalAdjust === 'time' ? base + delta : goalSecondsAtPace(Number(preferences.distance), Math.max(1, base / Number(preferences.distance) + delta)));
  });
  // Wheel input changes a focused slider only; scrolling elsewhere keeps scrolling the page.
  let wheelDelta = 0;
  container.addEventListener('wheel', event => {
    const slider = event.target;
    if (slider !== document.activeElement || ![time, pace].includes(slider) || !event.deltaY) return;
    event.preventDefault();
    wheelDelta += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    if (Math.abs(wheelDelta) < 40) return;
    const delta = Math.sign(wheelDelta) * (slider === time ? 60 : 5);
    wheelDelta = 0;
    const value = Number(slider.value) + delta;
    commit(slider === time ? value : goalSecondsAtPace(Number(preferences.distance), Math.max(1, value)));
  }, { passive: false });

  return {
    sync() {
      const distance = Number(preferences.distance);
      const bounds = goalTimeBounds(distance);
      const seconds = current();
      const safe = clamp(Number.isFinite(seconds) ? seconds : bounds.minSeconds, bounds);
      time.min = bounds.minSeconds;
      time.max = bounds.maxSeconds;
      time.value = safe;
      time.setAttribute('aria-valuetext', `${formatClock(safe)} en total`);
      pace.min = Math.floor(bounds.minSeconds / distance);
      pace.max = Math.ceil(bounds.maxSeconds / distance);
      pace.value = Math.round(safe / distance);
      pace.setAttribute('aria-valuetext', `${formatClock(safe / distance)} por kilómetro`);
      document.getElementById('goal-pace').textContent = Number.isFinite(seconds) && seconds > 0 ? `${formatClock(seconds / distance)}/km` : '—';
      for (const slider of [time, pace]) slider.style.setProperty('--slider-progress', `${100 * (Number(slider.value) - Number(slider.min)) / (Number(slider.max) - Number(slider.min))}%`);
      for (const button of container.querySelectorAll('[data-goal-adjust]')) button.disabled = Number(button.dataset.step) < 0 ? safe <= bounds.minSeconds : safe >= bounds.maxSeconds;
    }
  };
}
