import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equivalentPerformances, calibratedExponent } from '../lib/training/predictions.js';
import { getVolumeReference } from '../lib/training/volume.js';
import { getVolumeLevels } from '../lib/training/volume-levels.js';
import { createCalculator } from '../lib/training/calculator.js';
import { createPreparation } from '../lib/training/preparation.js';
import { readPredictorState } from '../assets/predictor.js';

const base = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'mcmillan' as const };
const close = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`);

test('Cameron matches the independent pinned sportanalytics numerical fixture', () => {
  const rows = equivalentPerformances({ distanceKm: 5, seconds: 1200 }, 'cameron');
  close(rows[1].seconds, 2499.661372648436, 1e-9);
  close(rows[0].seconds, 1200);
});

test('each fixed prediction model accepts exact custom distances without kilometre/metre confusion', () => {
  for (const model of ['daniels', 'riegel', 'cameron'] as const) {
    for (const distanceKm of [1.5, 3, 7.5, 12, 15, 21.0975, 42.195]) {
      const rows = equivalentPerformances({ distanceKm, seconds: distanceKm * 240 }, model);
      assert.ok(rows.every(row => Number.isFinite(row.seconds) && row.seconds > 0));
      assert.ok(rows[0].seconds < rows[1].seconds && rows[1].seconds < rows[2].seconds && rows[2].seconds < rows[3].seconds);
      for (const row of rows) close(row.pace * row.distanceKm, row.seconds);
    }
  }
  for (const distanceKm of [0, 1, 42.196, NaN, Infinity]) assert.throws(() => equivalentPerformances({ distanceKm, seconds: 3000 }));
});

test('personal power law recovers both measured performances and does not alter fixed models', () => {
  const first = { distanceKm: 5, seconds: 1200 };
  const second = { distanceKm: 10, seconds: 1200 * 2 ** 1.09 };
  const fixed = equivalentPerformances(first, 'riegel');
  close(calibratedExponent(first, second), 1.09);
  const personal = equivalentPerformances(first, 'personal', second);
  close(personal[0].seconds, first.seconds);
  close(personal[1].seconds, second.seconds);
  assert.deepEqual(equivalentPerformances(first, 'riegel'), fixed);
  assert.throws(() => calibratedExponent(first, first), /distancias distintas/);
  assert.throws(() => calibratedExponent(first, { distanceKm: 10, seconds: 1500 }), /curva de resistencia/);
});

test('McMillan volume is derived from published durations, actual days and estimated endurance pace', () => {
  const paces = createCalculator(base).paces;
  const intermediate = getVolumeReference('mcmillan', base.distanceKm, { levelId: 'm3', daysPerWeek: 5, paces });
  assert.equal(intermediate.attribution, 'derived');
  assert.equal(intermediate.weeklyKm, 41.4);
  assert.equal(getVolumeReference('mcmillan', base.distanceKm, { levelId: 'm4', daysPerWeek: 5, paces }).weeklyKm, 59);
  assert.equal(getVolumeReference('mcmillan', base.distanceKm, { levelId: 'm5', daysPerWeek: 5, paces }).weeklyKm, 76.2);
  assert.equal(getVolumeReference('mcmillan', base.distanceKm, { levelId: 'm3', daysPerWeek: 6, paces }).weeklyKm, 48.6);
  assert.match(intermediate.explanation, /conversión propia/);
  assert.equal(getVolumeLevels('mcmillan', base.distanceKm)[0].id, 'm3');
});

test('published Pfitzinger level ranges change base volume without using a race-time classification', () => {
  for (const [levelId, half, marathon] of [['p2', 48, 48], ['p3', 68, 74], ['p4', 89, 92]] as const) {
    assert.equal(getVolumeReference('pfitzinger', 21.0975, { levelId }).weeklyKm, half);
    assert.equal(getVolumeReference('pfitzinger', 42.195, { levelId }).weeklyKm, marathon);
  }
  assert.equal(getVolumeLevels('daniels', 42.195).length, 0);
  assert.equal(getVolumeLevels('pfitzinger', 10).length, 0);
});

test('all offered profiles create usable five- and six-day preparations for the reviewed intermediate goals', () => {
  for (const methodId of ['mcmillan', 'pfitzinger'] as const) for (const distanceKm of [21.0975, 42.195]) for (const level of getVolumeLevels(methodId, distanceKm)) for (const daysPerWeek of [5, 6]) {
    const input = { methodId, distanceKm, goalSeconds: distanceKm < 30 ? 5340 : 10800, daysPerWeek };
    const volume = getVolumeReference(methodId, distanceKm, { levelId: level.id, daysPerWeek, paces: createCalculator(input).paces });
    const plan = createPreparation({ ...input, weeklyKm: volume.weeklyKm });
    assert.equal(plan.weeks[0].days.filter(day => day.distanceKm > 0).length, daysPerWeek);
  }
});

test('legacy predictor fields remain a 10K while custom distances and a second mark persist independently', () => {
  const legacy = readPredictorState({ hours: '', minutes: '50', seconds: '' });
  assert.equal(legacy.distance, '10');
  assert.equal(legacy.hours, '0');
  const state = readPredictorState({ distance: 'custom', customDistance: '7.5', secondEnabled: true, secondDistance: '5', secondMinutes: '20' });
  assert.equal(state.customDistance, '7.5');
  assert.equal(state.secondEnabled, true);
  assert.equal(state.secondMinutes, '20');
});
