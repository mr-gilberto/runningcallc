import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPreparation } from '../lib/training/preparation.js';
import { isQualitySession } from '../lib/training/planner.js';
import { METHODS } from '../lib/training/methods.js';
import type { PreparationInput } from '../lib/training/types.ts';

const base: PreparationInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', weeklyKm: 35, daysPerWeek: 5 };

test('preparation has relative weeks, a reduced lead-in and exactly one race at the end', () => {
  for (const [distanceKm, count] of [[5, 8], [10, 8], [21.0975, 12], [42.195, 18]]) {
    const plan = createPreparation({ ...base, distanceKm, goalSeconds: distanceKm * 300 });
    assert.equal(plan.weeks.length, count);
    assert.equal(plan.recommendedWeeks, count);
    assert.equal(plan.weeks[0].number, 1);
    assert.equal(plan.weeks[0].weeksToRace, count - 1);
    assert.equal(plan.weeks.at(-1)!.weeksToRace, 0);
    assert.equal(plan.weeks.at(-2)!.phase, 'taper');
    assert.ok(plan.weeks.at(-2)!.totalKm < plan.weeks.at(-3)!.totalKm);
    const races = plan.weeks.flatMap(week => week.days).filter(day => day.type === 'race');
    assert.equal(races.length, 1);
    assert.equal(races[0].weekday, 5);
    assert.equal(races[0].distanceKm, distanceKm);
    assert.ok(Math.abs(races[0].durationSeconds - distanceKm * 300) < .00001);
    assert.equal('startDate' in plan.weeks[0], false);
    assert.equal('date' in plan.weeks[0].days[0], false);
    assert.doesNotMatch(JSON.stringify(plan), /2000-01/);
  }
});

test('every approach retains five days and two explicit quality sessions across the complete preparation', () => {
  for (const method of METHODS) for (const weeks of [4, 12, 24]) {
    const plan = createPreparation({ ...base, methodId: method.id, weeks });
    for (const week of plan.weeks) {
      assert.equal(week.days.filter(day => day.distanceKm > 0).length, 5);
      for (const day of [0, 3]) assert.ok(isQualitySession(week.days[day]), `${method.id} week ${week.number}`);
      for (const day of [1, 4]) assert.equal(week.days[day].type, 'medium');
      for (const day of [2, 6]) assert.equal(week.days[day].type, 'rest');
      assert.equal(week.days[5].type, week.number === weeks ? 'race' : 'long');
      for (const session of week.days) {
        assert.ok(Math.abs(session.durationSeconds - session.segments.reduce((sum, part) => sum + part.durationSeconds, 0)) < .00001);
        if (session.repetitions) assert.ok(Math.abs(session.repetitions.referenceWorkSeconds - session.referencePace! * session.repetitions.distanceMeters / 1000) < .00001);
      }
    }
  }
});

test('custom duration remains independent of the goal and recent fitness', () => {
  const short = createPreparation({ ...base, weeks: 8 });
  const long = createPreparation({ ...base, weeks: 16 });
  assert.equal(short.weeks.length, 8);
  assert.equal(long.weeks.length, 16);
  assert.deepEqual(short.paces, long.paces);
  assert.ok(short.alerts.some(alert => alert.includes('menos de las 12')));
  const recent = { distanceKm: 10, seconds: 3000 };
  assert.deepEqual(createPreparation({ ...base, fitness: recent }).paces, createPreparation({ ...base, goalSeconds: 6000, fitness: recent }).paces);
  for (const weeks of [0, 3, 25, 12.5, NaN]) assert.throws(() => createPreparation({ ...base, weeks }));
  assert.throws(() => createPreparation({ ...base, weeklyKm: 250 }), /sesiones demasiado largas/);
});
