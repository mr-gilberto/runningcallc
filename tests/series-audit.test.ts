import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalculator } from '../lib/training/calculator.js';
import { createPreparation } from '../lib/training/preparation.js';
import { buildSeriesCatalogue } from '../lib/training/pace-guide.js';
import { renderPaces } from '../assets/pace-view.js';
import { getPlanId } from '../assets/training-log.js';
import { vickersMarathon } from '../lib/training/forecast.js';

const base = { distanceKm: 5, goalSeconds: 1500, weeklyKm: 40, daysPerWeek: 5, methodId: 'tinman' as const };

test('Tinman CV is not truncated to the VO2max five-minute ceiling in tables or workouts', () => {
  const plan = createPreparation(base);
  const oneKm = plan.series.long.find(row => row.distanceMeters === 1000)!.fast;
  assert.ok(oneKm.referenceSeconds > 300);
  assert.equal(oneKm.durationLimitSeconds, null);
  assert.equal(oneKm.withinDuration, true);
  const day = plan.weeks[2].days[0];
  assert.equal(day.repetitions!.distanceMeters, 1200);
  assert.ok(day.repetitions!.referenceWorkSeconds > 300);
  assert.ok(day.hardSeconds <= 2400);
  assert.match(renderPaces(plan, 'long'), /no comparten el techo de cinco minutos/);
  assert.doesNotMatch(renderPaces(plan, 'long'), /límite de referencia es 5 minutos/);
});

test('short and long catalogue explanations follow the actual intensity limit', () => {
  const daniels = createCalculator({ ...base, methodId: 'daniels' });
  const first = createCalculator({ ...base, methodId: 'first' });
  assert.match(renderPaces(daniels, 'short'), /límite de referencia es 2 minutos/i);
  assert.match(renderPaces(first, 'short'), /límite de referencia es 5 minutos/i);
  assert.match(renderPaces(createCalculator(base), 'short'), /no comparten el techo de cinco minutos/);
  assert.equal(daniels.series.long[0].fast.durationLimitSeconds, 300);
});

test('Hansons specific work uses longer controlled blocks and matches the week-specific table', () => {
  const plan = createPreparation({ ...base, methodId: 'hansons', distanceKm: 42.195, goalSeconds: 10800, weeks: 18, weeklyKm: 64, currentWeeklyKm: 50, fitness: { distanceKm: 10, seconds: 3000 } });
  const day = plan.weeks[10].days[0];
  assert.equal(day.workout!.kind, 'strength');
  assert.equal(day.repetitions!.distanceMeters, 1600);
  assert.ok(day.repetitions!.referenceWorkSeconds > 300);
  assert.ok(day.hardSeconds <= 2400);
  const series = buildSeriesCatalogue(plan.paces, 'hansons', { distanceKm: 42.195, week: 11 });
  const row = series.long.find(row => row.distanceMeters === 1600)!.fast;
  assert.equal(row.referenceSeconds, day.repetitions!.referenceWorkSeconds);
  assert.equal(row.durationLimitSeconds, null);
  assert.ok(Math.abs(day.segments.find(segment => segment.kind === 'recover')!.distanceKm - .4) < 1e-9);
  assert.match(renderPaces(plan, 'long', 11), /Semana 11 · fase específica/);
  assert.match(renderPaces(plan, 'long', 18, true), /activación de carrera/);
  assert.equal(buildSeriesCatalogue(plan.paces, 'hansons', { distanceKm: 42.195, week: 18, activation: true }).longProfile.kind, 'interval');
});

test('actual mileage adjusts specific MP without changing VDOT-based fast intensities', () => {
  const input = { distanceKm: 42.195, goalSeconds: 10800, methodId: 'hansons' as const, fitness: { distanceKm: 10, seconds: 3000 } };
  const equivalent = createCalculator(input);
  const actual = createCalculator({ ...input, currentWeeklyKm: 50 });
  assert.equal(actual.raceBasis, 'vickers');
  assert.equal(actual.paces.race.fast, vickersMarathon(input.fitness, 50) / 42.195);
  assert.ok(actual.paces.race.fast > equivalent.paces.race.fast);
  for (const key of ['easy', 'recovery', 'interval', 'repetition'] as const) assert.deepEqual(actual.paces[key], equivalent.paces[key]);
  assert.equal(createCalculator({ ...input, currentWeeklyKm: 200 }).raceBasis, 'equivalence');
});

test('all method examples agree with their actual 400m catalogue instead of silently using repetition pace', () => {
  for (const methodId of ['daniels', 'higdon', 'hansons', 'pfitzinger', 'mcmillan', 'tinman', 'first'] as const) {
    const calculator = createCalculator({ ...base, distanceKm: 10, goalSeconds: 3000, methodId });
    const example = calculator.examples.find(row => row.label === 'Tramos rápidos cortos')!;
    assert.equal(example.referenceTime, calculator.series.short.find(row => row.distanceMeters === 400)!.referenceSeconds);
  }
});

test('actual volume is a domain-level starting cap and participates in plan identity', () => {
  const input = { ...base, methodId: 'hansons' as const, distanceKm: 42.195, goalSeconds: 10800, weeks: 18, weeklyKm: 64, currentWeeklyKm: 50, fitness: { distanceKm: 10, seconds: 3000 } };
  assert.ok(createPreparation(input).weeks[0].totalKm <= 50 + 1e-6);
  assert.notEqual(getPlanId({ ...input, weeklyKm: 48 }), getPlanId({ ...input, weeklyKm: 48, currentWeeklyKm: 70 }));
});

test('quality retains time-based warmup and cooldown through recovery and taper without adding weekly volume', () => {
  for (const methodId of ['daniels', 'higdon', 'hansons', 'pfitzinger', 'mcmillan', 'tinman', 'first'] as const) for (const distanceKm of [5, 10, 21.0975, 42.195]) for (const daysPerWeek of [5, 6]) {
    const weeklyKm = distanceKm >= 30 ? 60 : 42;
    const plan = createPreparation({ distanceKm, goalSeconds: distanceKm * 300, methodId, weeklyKm, daysPerWeek });
    for (const week of plan.weeks) for (const day of [week.days[0], week.days[3]]) {
      assert.ok(day.segments.find(segment => segment.kind === 'warmup')!.durationSeconds >= 600 - 1e-6, `${methodId} ${distanceKm} week ${week.number} warmup`);
      assert.ok(day.segments.find(segment => segment.kind === 'cooldown')!.durationSeconds >= 300 - 1e-6);
      assert.ok(Math.abs(day.distanceKm - day.segments.reduce((sum, segment) => sum + segment.distanceKm, 0)) < 1e-6);
    }
    assert.ok(plan.weeks[0].totalKm <= weeklyKm + 1e-6);
  }
});
