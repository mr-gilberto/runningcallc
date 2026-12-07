import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlan, parsePlanInput } from '../lib/training/planner.ts';
import { calculatePaces, midPace } from '../lib/training/pacing.ts';
import { METHODS } from '../lib/training/methods.ts';
import { formatClock, formatPace } from '../lib/training/format.ts';
import type { PlanInput } from '../lib/training/types.ts';

const base: PlanInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', startDate: '2026-12-07', weeklyKm: 35, daysPerWeek: 5 };
const close = (actual: number, expected: number, tolerance = .000001): void => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

test('canonical race calculation and exact half-marathon distance', () => {
  const five = calculatePaces({ ...base, fitness: { distanceKm: 5, seconds: 1200 } });
  close(five.vdot, 49.8, .05);
  assert.equal(formatPace(createPlan(base).target.pace), '4:13/km');
  assert.equal(formatPace(createPlan({ ...base, distanceKm: 10, goalSeconds: 3000 }).target.pace), '5:00/km');
  assert.equal(formatClock(59.6), '1:00');
});

test('changing the goal recalculates projected training without changing volume', () => {
  const slower = createPlan({ ...base, goalSeconds: 6600 });
  const faster = createPlan(base);
  assert.ok(faster.paces.interval.fast < slower.paces.interval.fast);
  close(faster.weeks[0].totalKm, base.weeklyKm);
  close(slower.weeks[0].totalKm, base.weeklyKm);
});

test('recent performance stays separate from the requested goal', () => {
  const input = { ...base, fitness: { distanceKm: 10, seconds: 3000 } };
  const a = createPlan(input);
  const b = createPlan({ ...input, goalSeconds: 6000 });
  assert.equal(a.paceBasis, 'recent');
  close(a.paces.interval.fast, b.paces.interval.fast);
  assert.notEqual(a.target.pace, b.target.pace);
});

test('repetition times, recovery count and total duration include every segment exactly once', () => {
  const plan = createPlan(base);
  const session = plan.weeks[0].days.find(day => day.repetitions)!;
  const reps = session.repetitions!;
  assert.equal(reps.distanceMeters, 400);
  close(reps.workSeconds.fast, plan.paces.repetition.fast * .4);
  const recoveries = session.segments.filter(segment => segment.kind === 'recover');
  assert.equal(recoveries.length, reps.count - 1);
  close(session.durationSeconds, session.segments.reduce((total, segment) => total + segment.durationSeconds, 0));
  assert.ok(session.durationSeconds > reps.count * reps.workSeconds.fast);
  assert.equal(session.segments[0].kind, 'warmup');
  assert.equal(session.segments.at(-1)?.kind, 'cooldown');
});

test('FIRST keeps its published per-mile pace conversions in the five-day adaptation', () => {
  const plan = createPlan({ ...base, methodId: 'first', daysPerWeek: 5 });
  close(plan.paces.threshold.fast - plan.paces.interval.fast, 40 / 1.609344);
  close(plan.paces.long.slow - plan.paces.interval.fast, 90 / 1.609344);
  assert.equal(plan.weeks[0].days.filter(day => day.distanceKm > 0).length, 5);
  assert.equal(plan.weeks[0].days.filter(day => day.type === 'medium').length, 2);
});

test('Hansons adapts to five days while retaining a distinct second-block strength pace', () => {
  const plan = createPlan({ ...base, methodId: 'hansons', daysPerWeek: 5, blockOffset: 1 });
  assert.equal(plan.weeks[0].days.filter(day => day.distanceKm > 0).length, 5);
  assert.equal(plan.weeks[0].days[2].type, 'rest');
  const series = plan.weeks[0].days.find(day => day.repetitions)!;
  close(series.paceRange!.fast, plan.paces.race.fast - 10 / 1.609344);
});

test('six choices produce distinct week structures rather than renamed copies', () => {
  const signatures = METHODS.map(method => {
    const plan = createPlan({ ...base, methodId: method.id, daysPerWeek: method.defaultDays });
    return JSON.stringify(plan.weeks.slice(0, 2).map(week => week.days.map(day => [day.type, day.title, day.paceRange])));
  });
  assert.equal(new Set(signatures).size, METHODS.length);
});

test('four-week dates cross the year correctly and the next block continues', () => {
  const current = createPlan(base);
  const next = createPlan({ ...base, blockOffset: 1 });
  assert.equal(current.weeks[0].startDate, '2026-12-07');
  assert.equal(current.weeks[3].endDate, '2027-01-03');
  assert.equal(next.weeks[0].startDate, '2027-01-04');
  assert.equal(next.weeks[3].endDate, '2027-01-31');
  assert.equal(next.weeks[0].number, 5);
  assert.deepEqual(createPlan(base), createPlan(base));
});

test('validation rejects invalid dates, wrong units, missing values and incompatible schedules', () => {
  for (const input of [null, {}, { ...base, distanceKm: 21097.5 }, { ...base, goalSeconds: 0 }, { ...base, weeklyKm: NaN }, { ...base, daysPerWeek: 3.5 }, { ...base, startDate: '2027-02-30' }, { ...base, methodId: 'unknown' }, { ...base, methodId: 'first', daysPerWeek: 6 }, { ...base, fitness: { distanceKm: 5, seconds: 0 } }, { ...base, blockOffset: 2 }]) {
    assert.throws(() => parsePlanInput(input));
  }
});

test('extreme goals are rejected independently of a valid recent race', () => {
  assert.throws(() => createPlan({ ...base, goalSeconds: 1, fitness: { distanceKm: 10, seconds: 3000 } }), /tiempo objetivo/);
});

test('unallocatable volume cannot create multi-hour tempo runs or hundred-kilometre long runs', () => {
  assert.throws(() => createPlan({ ...base, methodId: 'first', daysPerWeek: 5, weeklyKm: 250 }), /sesiones demasiado largas/);
});

test('every method respects the requested weekdays and both quality sessions use explicit repetitions', () => {
  for (const method of METHODS) for (const startDate of ['2026-12-07', '2026-12-09']) {
    const plan = createPlan({ ...base, methodId: method.id, startDate });
    for (const week of plan.weeks) for (const day of week.days) {
      const weekday = new Date(`${day.date}T12:00:00Z`).getUTCDay();
      if (weekday === 1 || weekday === 4) assert.ok(day.repetitions, `${method.id}: ${day.date} must have repetitions`);
      else if (weekday === 2 || weekday === 5) assert.equal(day.type, 'medium');
      else if (weekday === 6) assert.equal(day.type, 'long');
      else assert.equal(day.type, 'rest');
    }
  }
});

test('Daniels baseline stays within one rounded second of three observed official V.O2 cases', () => {
  const reference = JSON.parse(readFileSync(new URL('./official-reference.json', import.meta.url), 'utf8'));
  for (const observed of reference.cases) {
    const { paces, vdot } = calculatePaces({ ...base, distanceKm: observed.distanceKm, goalSeconds: observed.seconds });
    close(vdot, observed.vdot, .05);
    const actual = { easyFast: paces.easy.fast, easySlow: paces.easy.slow, threshold: paces.threshold.fast, interval: paces.interval.fast, repetition400: paces.repetition.fast * .4 };
    for (const key of Object.keys(actual) as (keyof typeof actual)[]) close(Math.round(actual[key]), observed[key], 1);
  }
});

test('method constraints, weekly totals, interval durations and 80/20 time budget across input combinations', () => {
  for (const method of METHODS) for (const distanceKm of [5, 10, 21.0975, 42.195]) for (const weeklyKm of [8, 20, 35, 70, 150]) {
    const goalSeconds = distanceKm * 300;
    for (const daysPerWeek of new Set([method.minDays, method.maxDays])) {
      let plan;
      try { plan = createPlan({ ...base, methodId: method.id, distanceKm, goalSeconds, weeklyKm, daysPerWeek }); }
      catch (error) { assert.match((error as Error).message, /sesiones demasiado largas|dos sesiones de series/); continue; }
      assert.equal(plan.weeks.length, 4);
      for (const week of plan.weeks) {
        assert.equal(week.days.length, 7);
        assert.equal(week.days.filter(day => day.distanceKm > 0).length, daysPerWeek);
        assert.ok(Number.isFinite(week.totalSeconds) && week.totalSeconds > 0);
        if (method.id === '8020') assert.ok(week.qualityPercent <= 20 + .0001);
        for (const day of week.days) {
          assert.ok(day.durationRange.min <= day.durationSeconds + .00001);
          assert.ok(day.durationRange.max + .00001 >= day.durationSeconds);
          if (method.id === 'daniels') {
            const workKm = day.segments.filter(segment => segment.kind === 'run').reduce((total, segment) => total + segment.distanceKm, 0);
            if (day.type === 'tempo') assert.ok(workKm <= week.totalKm * .1 + .00001);
            if (day.type === 'intervals') {
              const short = Math.abs(day.paceRange!.fast - plan.paces.repetition.fast) < .00001;
              assert.ok(workKm <= week.totalKm * (short ? .05 : .08) + .00001);
              assert.ok(day.repetitions!.workSeconds.slow <= (short ? 120 : 300) + .00001);
            }
            if (day.type === 'long') {
              assert.ok(day.distanceKm <= week.totalKm * .3 + .00001);
              assert.ok(day.durationRange.max <= 9000 + .00001);
            }
          }
          if (day.type === 'tempo') assert.ok(day.hardSeconds <= (method.id === 'hansons' ? 3600 : 2400) + .00001);
          if (day.type === 'long') assert.ok(day.durationRange.max <= 10800 + .00001);
          for (const segment of day.segments) if (segment.kind === 'warmup' || segment.kind === 'cooldown') assert.ok(segment.durationSeconds <= 1200 + .00001);
        }
      }
    }
  }
});
