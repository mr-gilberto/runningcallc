import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalculator } from '../lib/training/calculator.js';
import { createPreparation, recommendedPreparationWeeks } from '../lib/training/preparation.js';
import { getVolumeReference } from '../lib/training/volume.js';
import { renderPreparation } from '../assets/plan-view.js';
import { renderPredictionTable } from '../assets/prediction-view.js';
import { readPredictorState } from '../assets/predictor.js';
import { predictFrom10K } from '../lib/training/predictions.js';

const base = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels' as const, daysPerWeek: 5, weeklyKm: 48 };
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('Higdon uses published 400 m repetitions and converts half-marathon long-run seconds per mile', () => {
  const plan = createPreparation({ ...base, methodId: 'higdon' });
  for (const week of plan.weeks.slice(0, -1)) assert.equal(week.days[0].repetitions!.distanceMeters, 400);
  close(plan.paces.long.fast - plan.paces.race.fast, 30 / 1.609344);
  close(plan.paces.long.slow - plan.paces.race.slow, 90 / 1.609344);
  const volume = getVolumeReference('higdon', 10);
  assert.equal(volume.weeklyKm, 32.2);
  // The verified entry-range midpoint must produce a usable plan, including race week.
  assert.doesNotThrow(() => createPreparation({ ...base, distanceKm: 10, goalSeconds: 3000, methodId: 'higdon', weeklyKm: volume.weeklyKm }));
});

test('Hansons Advanced phase rules distinguish half-marathon 10K from marathon-minus-10 per mile', () => {
  const half = createPreparation({ ...base, methodId: 'hansons', weeks: 18 });
  assert.deepEqual(half.weeks[4].days[0].paceRange, half.paces.interval);
  close(half.weeks[10].days[0].paceRange!.fast, half.paces.interval.slow);
  const marathon = createPreparation({ ...base, methodId: 'hansons', distanceKm: 42.195, goalSeconds: 10800, weeklyKm: 64, weeks: 18 });
  close(marathon.weeks[10].days[0].paceRange!.fast, marathon.paces.race.fast - 10 / 1.609344);
  for (const plan of [half, marathon]) for (const week of plan.weeks) {
    const tempo = week.days[3];
    assert.equal(tempo.repetitions, undefined);
    assert.equal(tempo.segments.filter(segment => segment.kind === 'run').length, 1);
    assert.equal(tempo.segments.filter(segment => segment.kind === 'recover').length, 0);
  }
});

test('McMillan medium-long and long paces agree; FIRST tempo stays continuous with its published conversion', () => {
  const mcmillan = createCalculator({ ...base, methodId: 'mcmillan' });
  assert.deepEqual(mcmillan.paces.medium, mcmillan.paces.long);
  const first = createPreparation({ ...base, methodId: 'first' });
  for (const week of first.weeks) {
    assert.equal(week.days[3].repetitions, undefined);
    assert.equal(week.days[3].segments.filter(segment => segment.kind === 'recover').length, 0);
    close(week.days[3].paceRange!.fast - first.paces.interval.fast, 40 / 1.609344);
  }
});

test('published preparation lengths differ from the shared fallback without overwriting custom lengths', () => {
  assert.equal(recommendedPreparationWeeks(21.0975, 'hansons'), 18);
  assert.equal(recommendedPreparationWeeks(21.0975, 'pfitzinger'), 11);
  assert.equal(recommendedPreparationWeeks(42.195, 'pfitzinger'), 16);
  assert.equal(recommendedPreparationWeeks(10, 'first'), 12);
  assert.equal(recommendedPreparationWeeks(42.195, 'first'), 16);
  assert.equal(createPreparation({ ...base, methodId: 'hansons', weeks: 8 }).weeks.length, 8);
});

test('mixed-session presentation names work pace explicitly beside the total', () => {
  const plan = createPreparation(base);
  const session = plan.weeks[0].days[0];
  assert.ok(Math.abs(session.durationSeconds / session.distanceKm - session.referencePace!) > 30);
  assert.match(renderPreparation(plan, 1), /Ritmo de los tramos/);
  assert.match(renderPreparation(createPreparation({ ...base, methodId: 'first' }), 1), /Ritmo de trabajo/);
});

test('predictor shows both models from one 10K and contains no training-goal column', () => {
  const html = renderPredictionTable({ daniels: predictFrom10K(3000), riegel: predictFrom10K(3000, 'riegel') });
  assert.match(html, /Daniels \/ Gilbert/);
  assert.match(html, /Riegel 1.06/);
  assert.match(html, /24:06/);
  assert.match(html, /23:59/);
  assert.doesNotMatch(html, /Para tu objetivo|Tu meta/);
  assert.deepEqual(readPredictorState({ hours: '', minutes: '50', seconds: '' }), { hours: '0', minutes: '50', seconds: '0' });
});


test('short-distance calculator times match each method’s planned short-work intensity', () => {
  for (const methodId of ['higdon', 'hansons', 'first', 'tinman', 'pfitzinger'] as const) {
    const plan = createPreparation({ ...base, methodId });
    const row = plan.series.short.find(row => row.distanceMeters === 400)!;
    close(row.referenceSeconds, plan.weeks[0].days[0].referencePace! * .4);
  }
  const pfitzinger = createPreparation({ ...base, methodId: 'pfitzinger' });
  const activation = pfitzinger.weeks.at(-1)!.days[0];
  const row = pfitzinger.series.short.find(row => row.distanceMeters === activation.repetitions!.distanceMeters)!;
  close(row.referenceSeconds, activation.repetitions!.referenceWorkSeconds);
});
