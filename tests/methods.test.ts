import { test } from 'node:test';
import assert from 'node:assert/strict';
import { METHODS } from '../lib/training/methods.js';
import { calculatePaces } from '../lib/training/pacing.js';
import { createPreparation } from '../lib/training/preparation.js';
import { parseCalculatorInput } from '../lib/training/calculator.js';
import { loadPreferences } from '../assets/preferences.js';
import formulas from '../lib/training/vendor/vdot-runner.mjs';
import type { PreparationInput } from '../lib/training/types.ts';

const base: PreparationInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', weeklyKm: 35, daysPerWeek: 5 };

test('Ritmo leads the seven adapted coaching approaches and 80/20 stays removed', () => {
  assert.deepEqual(METHODS.map(method => method.id), ['ritmo', 'daniels', 'higdon', 'hansons', 'pfitzinger', 'mcmillan', 'tinman', 'first']);
  assert.throws(() => parseCalculatorInput({ ...base, methodId: '8020' }), /métodos disponibles/);
});

test('McMillan alternates sprint and speed repetitions with distinct recovery rules', () => {
  const plan = createPreparation({ ...base, methodId: 'mcmillan' });
  const sprint = plan.weeks[0].days[0].repetitions!;
  const speed = plan.weeks[1].days[0].repetitions!;
  assert.equal(sprint.distanceMeters, 400);
  assert.ok(sprint.recoverySeconds >= sprint.referenceWorkSeconds * 2);
  assert.ok(sprint.recoverySeconds <= sprint.referenceWorkSeconds * 5);
  assert.equal(speed.distanceMeters, 800);
  assert.ok(speed.recoverySeconds >= speed.referenceWorkSeconds);
  assert.ok(speed.recoverySeconds < speed.referenceWorkSeconds + 15);
  assert.equal(plan.weeks[0].days[3].repetitions!.recoverySeconds, 60);
});

test('Tinman uses a 30–35 minute effort estimate and progresses distance and recovery', () => {
  const input = { ...base, methodId: 'tinman' as const };
  const { paces, vdot } = calculatePaces(input);
  for (const [pace, seconds] of [[paces.interval.fast, 1800], [paces.interval.slow, 2100]]) {
    const distanceMeters = seconds / pace * 1000;
    assert.ok(Math.abs(formulas.predictTimeDaniels(distanceMeters, vdot) - seconds) < .001);
  }
  assert.ok(paces.interval.slow < paces.threshold.fast);
  const plan = createPreparation(input);
  const repetitions = plan.weeks.slice(0, 3).map(week => week.days[0].repetitions!);
  assert.deepEqual(repetitions.map(rep => rep.distanceMeters), [800, 1000, 1200]);
  assert.deepEqual(repetitions.map(rep => rep.recoverySeconds), [90, 75, 60]);
  for (const week of plan.weeks.slice(0, 3)) assert.deepEqual(week.days[0].paceRange, paces.interval);
});

test('saved 80/20 preferences retain the goal and volume while selecting an available method', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify({ methodId: '8020', distance: '10', hours: '0', minutes: '50', weeklyKm: '42' }) } });
    const saved = loadPreferences();
    assert.equal(saved.methodId, 'daniels');
    assert.equal(saved.distance, '10');
    assert.equal(saved.minutes, '50');
    assert.equal(saved.weeklyKm, '42');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
