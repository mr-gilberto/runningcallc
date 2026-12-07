import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equivalentPerformances, predictFrom10K, PREDICTION_MODELS, RACE_DISTANCES } from '../lib/training/predictions.js';
import { createCalculator } from '../lib/training/calculator.js';
import { readPredictorState } from '../assets/predictor.js';

test('Riegel uses the disclosed 1.06 variant with seconds per kilometre distinct from finish time', () => {
  const rows = predictFrom10K(3000, 'riegel');
  assert.equal(rows[1].seconds, 3000);
  assert.equal(Math.round(rows[0].seconds), 1439);
  for (const row of rows) {
    assert.equal(row.seconds, 3000 * (row.distanceKm / 10) ** 1.06);
    assert.equal(row.pace, row.seconds / row.distanceKm);
  }
});

test('Daniels preserves the input and approximates the published V.O2 equivalence example', () => {
  const rows = predictFrom10K(3000);
  assert.equal(rows[1].seconds, 3000);
  // V.O2's Equivalent Performances article illustrates 5K 22:38 and marathon 3:35:59.
  const published = equivalentPerformances({ distanceKm: 5, seconds: 1358 }).at(-1)!;
  assert.ok(Math.abs(published.seconds - 12959) <= 3);
  assert.ok(rows[2].seconds > 3000 * 2);
});

test('all supported distances round-trip without rounding the internal equivalent', () => {
  for (const model of PREDICTION_MODELS) {
    for (const base of RACE_DISTANCES) {
      const original = { distanceKm: base, seconds: base * 300 };
      const rows = equivalentPerformances(original, model.id);
      assert.equal(rows.find(row => row.distanceKm === base)!.seconds, original.seconds);
      for (const row of rows) {
        const back = equivalentPerformances(row, model.id).find(item => item.distanceKm === base)!;
        assert.ok(Math.abs(back.seconds - original.seconds) < 0.00001);
      }
    }
  }
});

test('goal equivalences work in both directions without changing training inputs or calculated paces', () => {
  const goal = Object.freeze({ distanceKm: 42.195, goalSeconds: 10800, methodId: 'daniels' as const });
  const before = createCalculator(goal);
  const references = equivalentPerformances({ distanceKm: goal.distanceKm, seconds: goal.goalSeconds });
  assert.ok(references[2].seconds > 5000 && references[2].seconds < 5400);
  predictFrom10K(3000, 'riegel');
  predictFrom10K(2400, 'daniels');
  assert.deepEqual(createCalculator(goal), before);
});

test('invalid performances and unsupported models fail explicitly', () => {
  for (const seconds of [0, -1, NaN, Infinity, 1, 86400]) assert.throws(() => predictFrom10K(seconds));
  assert.throws(() => equivalentPerformances({ distanceKm: 1, seconds: 3600 }));
  assert.throws(() => predictFrom10K(3000, 'unknown' as never));
});

test('predictor state migrates a legacy 10K and accepts its own distance without training fields', () => {
  const legacy = readPredictorState({ hours: '', minutes: '50', seconds: '0', methodId: 'hansons' });
  assert.equal(legacy.distance, '10');
  assert.equal(legacy.hours, '0');
  assert.equal(legacy.minutes, '50');
  assert.equal('methodId' in legacy, false);
  assert.equal(readPredictorState({ distance: '42.195' }).distance, '42.195');
  assert.equal(readPredictorState({ distance: 'bad' }).distance, '10');
  assert.equal(readPredictorState(null).secondEnabled, false);
});
