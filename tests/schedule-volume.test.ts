import { test } from 'node:test';
import assert from 'node:assert/strict';
import { METHODS } from '../lib/training/methods.js';
import { getVolumeReference } from '../lib/training/volume.js';
import { createPreparation } from '../lib/training/preparation.js';
import { createPlan, isQualitySession } from '../lib/training/planner.js';

test('automatic volume profiles run for every method, distance and five/six-day choice', () => {
  for (const method of METHODS) for (const distanceKm of [5, 10, 21.0975, 42.195]) for (const daysPerWeek of [5, 6]) {
    const volume = getVolumeReference(method.id, distanceKm);
    assert.ok(volume.weeklyKm >= 8 && volume.weeklyKm <= 250);
    assert.ok(volume.explanation.length && /^(https:\/\/|\.\/docs\/)/.test(volume.source.url));
    const plan = createPreparation({ methodId: method.id, distanceKm, goalSeconds: distanceKm * 300, weeklyKm: volume.weeklyKm, daysPerWeek });
    for (const week of plan.weeks) {
      assert.equal(week.days.filter(day => day.distanceKm > 0).length, daysPerWeek);
      assert.ok(isQualitySession(week.days[0]) && isQualitySession(week.days[3]));
      assert.equal(week.days[1].type, 'medium');
      assert.equal(week.days[4].type, 'medium');
      assert.equal(week.days[2].type, daysPerWeek === 6 ? 'easy' : 'rest');
      assert.equal(week.days[6].type, 'rest');
      assert.equal(week.days[5].type, week.phase === 'race' ? 'race' : 'long');
    }
  }
});

test('six days redistribute weekly volume while preserving quality at moderate loads', () => {
  for (const method of METHODS) {
    const input = { methodId: method.id, distanceKm: 21.0975, goalSeconds: 5340, weeklyKm: 48, startDate: '2026-12-07' };
    const five = createPlan({ ...input, daysPerWeek: 5 });
    const six = createPlan({ ...input, daysPerWeek: 6 });
    for (let index = 0; index < 4; index++) {
      const a = five.weeks[index], b = six.weeks[index];
      assert.ok(Math.abs(a.totalKm - b.totalKm) < .00001);
      for (const day of [0, 3]) assert.deepEqual(a.days[day].repetitions, b.days[day].repetitions);
      assert.ok(b.days[2].distanceKm > 0);
      assert.deepEqual(b.days[2].paceRange, six.paces.recovery);
    }
  }
});

test('volume provenance distinguishes published values from app adaptations', () => {
  assert.equal(getVolumeReference('pfitzinger', 21.0975).weeklyKm, 48);
  assert.equal(getVolumeReference('pfitzinger', 42.195).attribution, 'published');
  for (const method of METHODS.filter(method => !['pfitzinger', 'hansons'].includes(method.id))) assert.equal(getVolumeReference(method.id, 21.0975).attribution, 'adapted');
  assert.notEqual(getVolumeReference('daniels', 5).weeklyKm, getVolumeReference('daniels', 42.195).weeklyKm);
  assert.throws(() => getVolumeReference('daniels', 123));
});
