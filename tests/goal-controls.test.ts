import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGoalSeconds, goalTimeFields, goalSecondsAtPace } from '../assets/goal-controls.js';
import { goalTimeBounds } from '../lib/training/pacing.js';
import { createCalculator } from '../lib/training/calculator.js';

test('empty hours and seconds default to zero without blocking a sub-hour goal', () => {
  const goalSeconds = readGoalSeconds({ hours: '', minutes: '50', seconds: '' });
  assert.equal(goalSeconds, 3000);
  assert.equal(createCalculator({ distanceKm: 10, goalSeconds, methodId: 'daniels' }).target.pace, 300);
  assert.equal(readGoalSeconds({ hours: '', minutes: '', seconds: '' }), 0);
  for (const fields of [{ hours: '1.5' }, { hours: '-1' }, { minutes: '60' }, { seconds: 'no' }]) assert.throws(() => readGoalSeconds(fields));
});

test('time adjustments carry hours and minutes while preserving exact seconds', () => {
  assert.deepEqual(goalTimeFields(3600), { hours: '1', minutes: '00', seconds: '00' });
  assert.deepEqual(goalTimeFields(3599), { hours: '0', minutes: '59', seconds: '59' });
  for (const seconds of [1, 59, 60, 2999, 3000, 3600, 5340, 86399]) assert.equal(readGoalSeconds(goalTimeFields(seconds)), seconds);
  assert.throws(() => goalTimeFields(NaN));
  assert.throws(() => goalTimeFields(86400));
});

test('pace controls use seconds per kilometre and round only the resulting finish time', () => {
  assert.equal(goalSecondsAtPace(10, 300), 3000);
  assert.equal(goalSecondsAtPace(5, 240), 1200);
  assert.equal(goalSecondsAtPace(21.0975, 253), 5338);
  assert.equal(goalSecondsAtPace(42.195, 300), 12659);
  assert.equal(readGoalSeconds(goalTimeFields(5340)), 5340); // Rendering must not round the original goal through displayed pace.
  for (const [distance, pace] of [[0, 300], [10, 0], [NaN, 300]]) assert.throws(() => goalSecondsAtPace(distance, pace));
});

test('slider endpoints stay within the existing calculation limits for each race distance', () => {
  for (const distanceKm of [5, 10, 21.0975, 42.195]) {
    const bounds = goalTimeBounds(distanceKm);
    assert.ok(Number.isInteger(bounds.minSeconds) && Number.isInteger(bounds.maxSeconds));
    assert.ok(bounds.minSeconds < bounds.maxSeconds);
    for (const goalSeconds of [bounds.minSeconds, bounds.maxSeconds]) assert.doesNotThrow(() => createCalculator({ distanceKm, goalSeconds, methodId: 'daniels' }));
  }
  assert.throws(() => goalTimeBounds(0));
});
