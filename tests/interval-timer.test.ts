import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTimerSteps, createIntervalTimer } from '../assets/interval-timer.js';
import { createPreparation } from '../lib/training/preparation.js';

const step = (kind = 'run', durationSeconds = 60, label = 'Corre') => ({ kind, label, durationSeconds });
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('timer uses the exact expanded session segments without inventing repetitions', () => {
  const plan = createPreparation({ distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', weeklyKm: 35, daysPerWeek: 5 });
  for (const session of plan.weeks[0].days) {
    const steps = buildTimerSteps(session);
    close(steps.reduce((sum, part) => sum + part.durationSeconds, 0), session.durationSeconds);
    assert.deepEqual(steps.map(part => part.kind), session.segments.map(part => part.kind));
    assert.deepEqual(steps.map(part => part.label), session.segments.map(part => part.label));
    assert.notEqual(steps, session.segments);
  }
  const segments = [step('warmup', 30), step('run', 20), step('recover', 10), step('run', 20), step('cooldown', 30)];
  const fakeRepetitions = { segments, repetitions: { count: 99 } };
  const steps = buildTimerSteps(fakeRepetitions);
  assert.equal(steps.length, 5);
  assert.equal(steps[2].durationSeconds, 10);
  close(createIntervalTimer(steps).snapshot().totalSeconds, 110);
});

test('zero durations and rest are skipped while timed recoveries are retained', () => {
  assert.deepEqual(buildTimerSteps({ type: 'rest', segments: [] }), []);
  assert.deepEqual(buildTimerSteps({ segments: [step('warmup', 0), step('rest', 100), step('recover', 15)] }), [step('recover', 15)]);
  const timer = createIntervalTimer([step('run', 0)]);
  assert.equal(timer.snapshot().finished, true);
  assert.equal(timer.start().progress, 1);
  assert.equal(timer.snapshot().step, null);
});

test('invalid steps and clocks fail rather than silently substituting durations', () => {
  for (const seconds of [-1, NaN, Infinity, '20', undefined]) assert.throws(() => buildTimerSteps({ segments: [{ ...step(), durationSeconds: seconds }] } as never));
  for (const part of [null, step('mystery'), step('run', 60, ''), { kind: 'run', durationSeconds: 60 }]) {
    assert.throws(() => buildTimerSteps({ segments: [part] } as never));
  }
  assert.throws(() => buildTimerSteps(null as never));
  assert.throws(() => buildTimerSteps({} as never));
  assert.throws(() => createIntervalTimer([step('run', Number.MAX_VALUE), step('run', Number.MAX_VALUE)]));
  assert.throws(() => createIntervalTimer([step()], { now: 0 } as never));
  assert.throws(() => createIntervalTimer([step()], { now: () => NaN }).start());
});

test('clock catch-up crosses warmup, work and recovery even with no intermediate ticks', () => {
  let now = 1000;
  const timer = createIntervalTimer([step('warmup', 10), step('run', 20), step('recover', 5), step('run', 20), step('cooldown', 10)], { now: () => now });
  assert.equal(timer.snapshot().status, 'idle');
  timer.start();
  now += 34000;
  const current = timer.snapshot();
  assert.equal(current.stepIndex, 2);
  assert.equal(current.step?.kind, 'recover');
  close(current.stepRemainingSeconds, 1);
  close(current.elapsedSeconds, 34);
  close(current.remainingSeconds, 31);
  now += 2000;
  assert.equal(timer.snapshot().stepIndex, 3);
  close(timer.snapshot().stepRemainingSeconds, 19);
});

test('pause excludes wall time and resuming cannot restart the current step', () => {
  let now = 0;
  const timer = createIntervalTimer([step('run', 100)], { now: () => now });
  timer.start(); now = 12345;
  close(timer.pause().elapsedSeconds, 12.345);
  now = 600000;
  close(timer.snapshot().elapsedSeconds, 12.345);
  timer.start(); timer.start();
  now += 7655;
  close(timer.snapshot().elapsedSeconds, 20);
  assert.equal(timer.pause().status, 'paused');
});

test('frequent irregular snapshots do not accumulate timer drift', () => {
  let now = 1000;
  const timer = createIntervalTimer([step('run', 10000)], { now: () => now });
  timer.start();
  for (let i = 0; i < 5000; i++) { now += 17.3; timer.snapshot(); }
  close(timer.snapshot().elapsedSeconds, (now - 1000) / 1000);
  close(timer.snapshot().stepRemainingSeconds, 10000 - (now - 1000) / 1000);
});

test('completion clamps background overshoot and notifies once per run', () => {
  let now = 0, finished = 0;
  const states: string[] = [];
  const timer = createIntervalTimer([step('run', 1), step('cooldown', 2)], {
    now: () => now, onChange: current => states.push(current.status), onFinish: current => { finished++; assert.equal(current.finished, true); }
  });
  timer.start(); now = 900000;
  assert.equal(timer.snapshot().status, 'finished');
  close(timer.snapshot().elapsedSeconds, 3);
  assert.equal(timer.snapshot().remainingSeconds, 0);
  assert.equal(timer.snapshot().stepIndex, 2);
  assert.equal(timer.snapshot().stepRemainingSeconds, 0);
  timer.pause(); timer.next(); timer.start(); timer.snapshot();
  assert.equal(finished, 1);
  assert.deepEqual(states, ['running', 'finished']);
  timer.reset(); timer.start(); now += 3000; timer.snapshot();
  assert.equal(finished, 2);
});

test('fractional durations finish at their mathematical deadline', () => {
  let now = 0;
  const timer = createIntervalTimer([step('run', .1), step('recover', .2)], { now: () => now });
  timer.start(); now = 100;
  assert.equal(timer.snapshot().step?.kind, 'recover');
  now = 300;
  assert.equal(timer.snapshot().finished, true);
});

test('next skips only the current segment and preserves paused/running status', () => {
  let now = 0;
  const timer = createIntervalTimer([step('warmup', 10), step('run', 20), step('recover', 5), step('cooldown', 10)], { now: () => now });
  timer.start(); now = 4000;
  assert.equal(timer.next().stepIndex, 1);
  close(timer.snapshot().elapsedSeconds, 10);
  now += 3000;
  close(timer.pause().stepRemainingSeconds, 17);
  now += 500000;
  assert.equal(timer.next().step?.kind, 'recover');
  assert.equal(timer.snapshot().status, 'paused');
  close(timer.snapshot().elapsedSeconds, 30);
  timer.start(); now += 5000;
  assert.equal(timer.snapshot().step?.kind, 'cooldown');
  assert.equal(timer.next().finished, true);
});

test('reset restores all steps and disposed timers stop without future callbacks', () => {
  let now = 0, changes = 0;
  const timer = createIntervalTimer([step('run', 100)], { now: () => now, onChange: () => changes++ });
  timer.start(); now = 9000;
  assert.equal(timer.reset().status, 'idle');
  close(timer.snapshot().elapsedSeconds, 0);
  timer.start(); now += 1000;
  const disposed = timer.dispose();
  close(disposed.elapsedSeconds, 1);
  assert.equal(disposed.disposed, true);
  const count = changes;
  now += 100000;
  close(timer.snapshot().elapsedSeconds, 1);
  assert.equal(changes, count);
  assert.throws(() => timer.start());
  assert.throws(() => timer.next());
  assert.throws(() => timer.reset());
  assert.doesNotThrow(() => timer.dispose());
});

test('mutating caller-owned segments cannot change an active session', () => {
  const source = [step('run', 60)];
  const timer = createIntervalTimer(source);
  source[0].durationSeconds = 10;
  source.push(step('recover', 10));
  assert.equal(timer.snapshot().totalSeconds, 60);
  assert.equal(timer.snapshot().stepCount, 1);
});
