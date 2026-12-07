import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalculator } from '../lib/training/calculator.js';
import { createPlan } from '../lib/training/planner.js';
import type { PaceCalculatorInput } from '../lib/training/types.ts';

const goal: PaceCalculatorInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels' };

test('the pace calculator needs only a race goal, not plan dates or weekly volume', () => {
  const calculator = createCalculator(goal);
  assert.equal(calculator.series.short[0].distanceMeters, 200);
  assert.equal(calculator.examples[0].referencePace, 315);
  assert.equal('weeks' in calculator, false);
});

test('invalid planning data cannot invalidate otherwise valid pace calculations', () => {
  const invalidPlan = { ...goal, startDate: '', weeklyKm: 0, daysPerWeek: 5 };
  assert.throws(() => createPlan(invalidPlan));
  assert.equal(createCalculator(invalidPlan).examples[0].referencePace, 315);
  const validPlan = createPlan({ ...goal, startDate: '2026-12-07', weeklyKm: 35, daysPerWeek: 5 });
  assert.deepEqual(validPlan.series, createCalculator(goal).series);
  assert.deepEqual(validPlan.examples, createCalculator(goal).examples);
});
