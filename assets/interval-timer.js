import { formatClock } from '../lib/training/format.js';

/** @typedef {{kind:string, label:string, durationSeconds:number}} TimerStep */
/** @typedef {{status:'idle'|'running'|'paused'|'finished', stepIndex:number, stepCount:number, step:Readonly<TimerStep>|null, stepElapsedSeconds:number, stepRemainingSeconds:number, elapsedSeconds:number, remainingSeconds:number, totalSeconds:number, progress:number, finished:boolean, disposed:boolean}} TimerSnapshot */
/** @typedef {{now?:()=>number, onChange?:(state:Readonly<TimerSnapshot>)=>void, onFinish?:(state:Readonly<TimerSnapshot>)=>void}} TimerOptions */

const KINDS = new Set(['warmup', 'run', 'recover', 'cooldown', 'cross', 'rest']);

/** @param {readonly TimerStep[]} steps */
function normalizedSteps(steps) {
  if (!Array.isArray(steps)) throw new Error('La sesión debe incluir sus tramos.');
  return Object.freeze(steps.flatMap(step => {
    if (!step || !KINDS.has(step.kind) || typeof step.label !== 'string' || !step.label.trim()
      || typeof step.durationSeconds !== 'number' || !Number.isFinite(step.durationSeconds) || step.durationSeconds < 0) {
      throw new Error('Cada tramo necesita un tipo, una descripción y una duración válida.');
    }
    if (!step.durationSeconds || step.kind === 'rest') return [];
    return [Object.freeze({ kind: step.kind, label: step.label, durationSeconds: step.durationSeconds })];
  }));
}

/** Copy the already expanded domain segments; never reconstruct repetition counts.
 * @param {{type?:string, segments:TimerStep[]}} session
 */
export function buildTimerSteps(session) {
  if (!session || typeof session !== 'object') throw new Error('Elige una sesión válida.');
  const steps = normalizedSteps(session.segments);
  return session.type === 'rest' ? Object.freeze([]) : steps;
}

/** The clock returns milliseconds. Reads catch up after suspended browser callbacks.
 * No scheduled jobs belong to this core; consumers request snapshots when needed.
 * elapsedSeconds is planned progress, including steps explicitly skipped with next().
 * @param {readonly TimerStep[]} inputSteps
 * @param {TimerOptions} [options]
 */
export function createIntervalTimer(inputSteps, { now = () => globalThis.performance?.now() ?? Date.now(), onChange, onFinish } = {}) {
  if (typeof now !== 'function' || onChange !== undefined && typeof onChange !== 'function'
    || onFinish !== undefined && typeof onFinish !== 'function') throw new Error('El reloj y los avisos del temporizador deben ser funciones.');
  const steps = normalizedSteps(inputSteps);
  let totalSeconds = 0;
  const ends = steps.map(step => totalSeconds += step.durationSeconds);
  if (!Number.isFinite(totalSeconds)) throw new Error('La duración total de la sesión no es válida.');
  const tolerance = Number.EPSILON * Math.max(1, totalSeconds) * 4;
  /** @type {'idle'|'running'|'paused'|'finished'} */
  let status = steps.length ? 'idle' : 'finished';
  let elapsedSeconds = 0, anchorElapsed = 0, anchorTime = 0;
  let lastTime = -Infinity, disposed = false, finishNotified = !steps.length;

  function clock() {
    const value = now();
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('El reloj del temporizador no es válido.');
    lastTime = Math.max(lastTime, value);
    return lastTime;
  }
  function activeIndex() {
    const index = ends.findIndex(end => end - elapsedSeconds > tolerance);
    return index < 0 ? steps.length : index;
  }
  /** @returns {Readonly<TimerSnapshot>} */
  function state() {
    const stepIndex = status === 'finished' ? steps.length : activeIndex();
    const step = steps[stepIndex] ?? null;
    const start = stepIndex ? ends[stepIndex - 1] : 0;
    const stepElapsedSeconds = step ? Math.min(step.durationSeconds, Math.max(0, elapsedSeconds - start)) : 0;
    return Object.freeze({ status, stepIndex, stepCount: steps.length, step, stepElapsedSeconds,
      stepRemainingSeconds: step ? Math.max(0, step.durationSeconds - stepElapsedSeconds) : 0,
      elapsedSeconds, remainingSeconds: Math.max(0, totalSeconds - elapsedSeconds), totalSeconds,
      progress: totalSeconds ? elapsedSeconds / totalSeconds : 1, finished: status === 'finished', disposed });
  }
  function refresh() {
    if (disposed || status !== 'running') return false;
    const previous = elapsedSeconds;
    elapsedSeconds = Math.min(totalSeconds, anchorElapsed + (clock() - anchorTime) / 1000);
    if (totalSeconds - elapsedSeconds <= tolerance) {
      elapsedSeconds = totalSeconds;
      status = 'finished';
    }
    return previous !== elapsedSeconds || status === 'finished';
  }
  function publish() {
    const current = state();
    const finishedNow = current.finished && !finishNotified;
    if (finishedNow) finishNotified = true;
    onChange?.(current);
    if (finishedNow) onFinish?.(current);
    return current;
  }
  function assertActive() {
    if (disposed) throw new Error('El temporizador ya está cerrado.');
  }
  function snapshot() { return refresh() ? publish() : state(); }

  return {
    snapshot,
    start() {
      assertActive();
      if (status === 'running' || status === 'finished') return snapshot();
      anchorTime = clock();
      anchorElapsed = elapsedSeconds;
      status = 'running';
      return publish();
    },
    pause() {
      assertActive();
      const changed = refresh();
      if (status === 'running') { status = 'paused'; return publish(); }
      return changed ? publish() : state();
    },
    reset() {
      assertActive();
      elapsedSeconds = anchorElapsed = 0;
      status = steps.length ? 'idle' : 'finished';
      finishNotified = !steps.length;
      return publish();
    },
    next() {
      assertActive();
      const changed = refresh();
      if (status === 'finished') return changed ? publish() : state();
      elapsedSeconds = ends[activeIndex()] ?? totalSeconds;
      if (totalSeconds - elapsedSeconds <= tolerance) {
        elapsedSeconds = totalSeconds;
        status = 'finished';
      } else if (status === 'running') {
        anchorTime = clock();
        anchorElapsed = elapsedSeconds;
      }
      return publish();
    },
    dispose() {
      if (disposed) return state();
      refresh();
      if (status === 'running') status = 'paused';
      disposed = true;
      return state();
    }
  };
}

/** Native dialog adapter. Closing discards the timer; it never records a workout.
 * Required: data-timer-label, data-timer-remaining and a progress[data-timer-progress].
 * Buttons: data-timer-action="start|pause|reset|next|close".
 * @param {HTMLDialogElement} dialog
 */
export function connectTimerDialog(dialog) {
  if (!dialog || typeof dialog.showModal !== 'function' || typeof dialog.close !== 'function') throw new Error('El temporizador necesita un diálogo nativo.');
  const label = dialog.querySelector('[data-timer-label]');
  const remaining = dialog.querySelector('[data-timer-remaining]');
  const progress = dialog.querySelector('progress[data-timer-progress]');
  if (!label || !remaining || !progress) throw new Error('Faltan los indicadores del temporizador.');
  const document = dialog.ownerDocument;
  let timer = null, tick = null, disposed = false;

  function stopTick() { if (tick !== null) clearTimeout(tick); tick = null; }
  function render(current) {
    label.textContent = current.step?.label ?? (current.stepCount ? 'Sesión terminada' : 'Sin tramos cronometrados');
    remaining.textContent = formatClock(Math.ceil(current.stepRemainingSeconds));
    progress.max = 1;
    progress.value = current.progress;
    progress.textContent = `${Math.round(current.progress * 100)}%`;
    dialog.dataset.timerStatus = current.status;
    const values = { status: { idle: 'Lista para empezar', running: 'En marcha', paused: 'En pausa', finished: 'Terminada' }[current.status],
      step: current.finished ? `${current.stepCount} / ${current.stepCount}` : `${current.stepIndex + 1} / ${current.stepCount}`,
      'total-remaining': formatClock(Math.ceil(current.remainingSeconds)) };
    for (const [key, value] of Object.entries(values)) {
      const output = dialog.querySelector(`[data-timer-${key}]`);
      if (output) output.textContent = value;
    }
    for (const button of dialog.querySelectorAll('[data-timer-action]')) {
      const action = button.dataset.timerAction;
      if (action === 'start') button.disabled = current.status === 'running' || current.finished;
      if (action === 'pause') button.disabled = current.status !== 'running';
      if (action === 'next') button.disabled = current.finished;
      if (action === 'reset') button.disabled = !current.elapsedSeconds && current.status !== 'running' && current.status !== 'paused';
    }
  }
  function update() {
    stopTick();
    if (!timer || !dialog.open || disposed) return;
    const current = timer.snapshot();
    render(current);
    if (current.status === 'running') tick = setTimeout(update, 250);
  }
  function release() { stopTick(); timer?.dispose(); timer = null; }
  // A queued close event from the previous opening must not discard a new timer.
  function closed() { if (!dialog.open) release(); }
  function close() { release(); if (dialog.open) dialog.close(); }
  function action(event) {
    const button = event.target?.closest?.('[data-timer-action]');
    if (!button || !dialog.contains(button)) return;
    const name = button.dataset.timerAction;
    if (!['start', 'pause', 'reset', 'next', 'close'].includes(name)) return;
    event.preventDefault();
    if (name === 'close') close();
    else if (timer) { timer[name](); update(); }
  }
  dialog.addEventListener('click', action);
  dialog.addEventListener('close', closed);
  document.addEventListener('visibilitychange', update);
  return {
    open(session) {
      if (disposed) throw new Error('El diálogo del temporizador ya está cerrado.');
      const nextTimer = createIntervalTimer(buildTimerSteps(session));
      release();
      timer = nextTimer;
      if (!dialog.open) dialog.showModal();
      update();
      return timer.snapshot();
    },
    close,
    dispose() {
      if (disposed) return;
      close();
      disposed = true;
      dialog.removeEventListener('click', action);
      dialog.removeEventListener('close', closed);
      document.removeEventListener('visibilitychange', update);
    }
  };
}
