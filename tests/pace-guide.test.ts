import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlan } from '../lib/training/planner.js';
import { calculatePaces, referencePace } from '../lib/training/pacing.js';
import { buildSeriesCatalogue, shorterSeriesReference, splitReference } from '../lib/training/pace-guide.js';
import { formatClock, formatPace } from '../lib/training/format.js';
import type { PlanInput } from '../lib/training/types.ts';

const input: PlanInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', startDate: '2026-12-07', weeklyKm: 35, daysPerWeek: 5 };

test('a useful guide is distinguished from the unchanged full method range', () => {
  const { paces } = calculatePaces(input);
  assert.equal(formatPace(referencePace(paces.easy)), '5:15/km');
  assert.equal(formatPace(paces.easy.fast), '4:59/km');
  assert.equal(formatPace(paces.easy.slow), '5:30/km');
  for (const range of Object.values(paces)) {
    const reference = referencePace(range);
    assert.ok(reference >= range.fast && reference <= range.slow);
    if (range.fast === range.slow) assert.equal(reference, range.fast);
  }
  assert.throws(() => referencePace({ fast: 330, slow: 299 }));
});

test('short repeats expose 200, 300, 400, 500 and 600 m in seconds per repetition', () => {
  const plan = createPlan(input);
  assert.deepEqual(plan.series.short.map(row => row.distanceMeters), [200, 300, 400, 500, 600]);
  const times = plan.series.short.map(row => Math.round(row.referenceSeconds));
  assert.deepEqual(times.slice(0, 3), [43, 65, 86]);
  assert.equal(formatClock(plan.series.short[2].referenceSeconds), '1:26');
  assert.notEqual(plan.series.short[2].referenceSeconds, plan.series.short[2].referencePace);
  assert.equal(plan.series.short[2].withinDuration, true);
  assert.equal(plan.series.short[4].withinDuration, false);
  assert.match(plan.series.short[4].durationNote!, /2 min/);
});

test('long repeats distinguish fast and controlled work at the same distance', () => {
  const { paces } = calculatePaces(input);
  const catalogue = buildSeriesCatalogue(paces);
  assert.deepEqual(catalogue.long.map(row => row.distanceMeters), [600, 800, 1000, 1200, 1600, 2000]);
  const km = catalogue.long.find(row => row.distanceMeters === 1000)!;
  assert.equal(formatClock(km.fast.referenceSeconds), '3:49');
  assert.equal(formatClock(km.controlled.referenceSeconds), '4:09');
  const mile = catalogue.long.find(row => row.distanceMeters === 1600)!;
  assert.equal(mile.fast.withinDuration, false);
  assert.match(mile.fast.durationNote!, /5 min/);
  assert.equal(mile.controlled.withinDuration, true);
  assert.throws(() => splitReference(paces.interval, 0));
});

test('overlong repetitions suggest a concrete shorter distance at the same pace', () => {
  for (const [pace, distance, limit, expectedDistance, expectedTime] of [[312, 1000, 300, 800, '4:10'], [229, 1600, 300, 1200, '4:35'], [215, 600, 120, 500, '1:48'], [600, 600, 300, 500, '5:00']] as const) {
    const row = splitReference({ fast: pace, slow: pace }, distance, limit);
    const suggestion = shorterSeriesReference(row)!;
    assert.equal(suggestion.distanceMeters, expectedDistance);
    assert.equal(formatClock(suggestion.referenceSeconds), expectedTime);
    assert.deepEqual(suggestion.pace, row.pace);
    assert.ok(suggestion.distanceMeters < row.distanceMeters);
    assert.ok(suggestion.seconds.slow <= limit);
  }
  const ranged = shorterSeriesReference(splitReference({ fast: 300, slow: 360 }, 1000, 300))!;
  assert.equal(ranged.distanceMeters, 800); // The slow end must also fit.
  assert.equal(shorterSeriesReference(splitReference({ fast: 312, slow: 312 }, 800, 300)), null);
  assert.equal(shorterSeriesReference(splitReference({ fast: 312, slow: 312 }, 2000)), null);
  assert.equal(shorterSeriesReference(splitReference({ fast: 900, slow: 900 }, 200, 120)), null);
});

test('guide durations and workout totals use the same reference pace', () => {
  const plan = createPlan(input);
  const easy = plan.examples.find(example => example.label === 'Rodaje suave')!;
  assert.equal(easy.referencePace, 315);
  assert.equal(easy.referenceTime, 315 * 5);
  for (const week of plan.weeks) for (const session of week.days) {
    for (const segment of session.segments) if (segment.pace) {
      assert.equal(segment.referencePace, referencePace(segment.pace));
      assert.ok(Math.abs(segment.durationSeconds - segment.distanceKm * segment.referencePace!) < .00001);
    }
    if (session.repetitions) assert.ok(Math.abs(session.repetitions.referenceWorkSeconds - session.referencePace! * session.repetitions.distanceMeters / 1000) < .00001);
    assert.ok(Math.abs(session.durationSeconds - session.segments.reduce((sum, segment) => sum + segment.durationSeconds, 0)) < .00001);
  }
});

test('all displayed splits update when the goal changes', () => {
  const before = createPlan(input);
  const after = createPlan({ ...input, distanceKm: 10, goalSeconds: 3000 });
  assert.notEqual(before.examples[0].referencePace, after.examples[0].referencePace);
  for (let i = 0; i < before.series.short.length; i++) assert.notEqual(before.series.short[i].referenceSeconds, after.series.short[i].referenceSeconds);
  for (let i = 0; i < before.series.long.length; i++) assert.notEqual(before.series.long[i].fast.referenceSeconds, after.series.long[i].fast.referenceSeconds);
});

test('200 m, 300 m and 400 m calculations stay within one rounded second of observed V.O2 results', () => {
  const cases = JSON.parse(readFileSync(new URL('./official-reference.json', import.meta.url), 'utf8')).cases;
  const observed = [ { m200: 44, m300: 66, m400: 88 }, { m200: 53, m300: 80, m400: 107 }, { m200: 43, m300: 64, m400: 86 } ];
  cases.forEach((race: { distanceKm: number; seconds: number }, index: number) => {
    const { paces } = calculatePaces({ ...input, distanceKm: race.distanceKm, goalSeconds: race.seconds });
    for (const meters of [200, 300, 400]) {
      const expected = observed[index][`m${meters}` as keyof typeof observed[number]];
      assert.ok(Math.abs(Math.round(splitReference(paces.repetition, meters).referenceSeconds) - expected) <= 1);
    }
  });
});
