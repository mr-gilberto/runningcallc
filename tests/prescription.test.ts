import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { METHODS } from '../lib/training/methods.js';
import { createPreparation } from '../lib/training/preparation.js';
import { createCalculator } from '../lib/training/calculator.js';
import { qualityPolicy, describePrescription } from '../lib/training/prescription.js';
import { referencePace } from '../lib/training/pacing.js';
import { getVolumeReference } from '../lib/training/volume.js';
import { renderPaces } from '../assets/pace-view.js';
import { renderSession } from '../assets/plan-view.js';
import { defaults } from '../assets/preferences.js';
import type { PreparationInput, TrainingSession } from '../lib/training/types.ts';

const base: PreparationInput = { methodId: 'ritmo', distanceKm: 10, goalSeconds: 3000, weeklyKm: 42, currentWeeklyKm: 42, daysPerWeek: 5, fitness: { distanceKm: 10, seconds: 3000 } };
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test('one kilometre of threshold and aerobic intervals have different intensity, duration and recovery', () => {
  const plan = createPreparation({ ...base, methodId: 'daniels' });
  const [interval, threshold] = [plan.weeks[1].days[0], plan.weeks[1].days[3]];
  assert.equal(interval.repetitions!.distanceMeters, 1000);
  assert.equal(threshold.repetitions!.distanceMeters, 1000);
  assert.ok(interval.referencePace! < threshold.referencePace!);
  assert.ok(interval.repetitions!.referenceWorkSeconds < threshold.repetitions!.referenceWorkSeconds);
  assert.ok(interval.repetitions!.recoverySeconds > threshold.repetitions!.recoverySeconds);
  assert.equal(interval.prescription!.category, 'long-interval');
  assert.equal(threshold.prescription!.category, 'threshold');
});

test('192 synthetic complete plans audit every quality session and actual weekly budget across four distances', () => {
  let plans = 0;
  for (const method of METHODS) for (const distanceKm of [5, 10, 21.0975, 42.195]) for (const daysPerWeek of [5, 6]) for (const raceSeconds of [2400, 3000, 3600]) {
    const weeklyKm = distanceKm >= 30 ? 60 : 42;
    const plan = createPreparation({ ...base, methodId: method.id, distanceKm, goalSeconds: distanceKm * 300, weeklyKm, currentWeeklyKm: weeklyKm, daysPerWeek, fitness: { distanceKm: 10, seconds: raceSeconds } });
    plans++;
    for (const week of plan.weeks) {
      assert.equal(week.days.filter(day => day.distanceKm > 0).length, daysPerWeek);
      const trainingKm = week.totalKm; // The published weekly-mileage denominator includes the race.
      for (const day of week.days) {
        close(day.durationSeconds, day.segments.reduce((sum, segment) => sum + segment.durationSeconds, 0));
        close(day.distanceKm, day.segments.reduce((sum, segment) => sum + segment.distanceKm, 0));
        if (!day.workout) continue;
        const p = day.prescription!;
        assert.deepEqual(p.violations, []);
        const policy = qualityPolicy(day.workout, method.id, { distanceKm, activation: week.phase === 'race' });
        assert.ok(p.workKm <= trainingKm * policy.fraction + 1e-5, `${method.id} ${distanceKm} week ${week.number}: actual weekly load`);
        assert.ok(p.workKm <= policy.absoluteKm + 1e-5);
        assert.ok(p.workSeconds <= policy.timeLimitSeconds + 1e-5);
        assert.equal(p.recoveryCount, day.repetitions ? p.repetitionCount - 1 : 0);
        close(p.workSeconds, day.hardSeconds);
        if (day.repetitions) {
          const rep = day.repetitions;
          close(p.workSeconds, rep.referenceWorkSeconds * rep.count);
          close(p.recoverySeconds, rep.recoverySeconds * (rep.count - 1));
          close(p.workRecoveryRatio!, rep.referenceWorkSeconds / rep.recoverySeconds);
          if (policy.repetitionLimitSeconds !== null) assert.ok(rep.workSeconds.slow <= policy.repetitionLimitSeconds + 1e-6);
          if (policy.minimumRepetitionSeconds !== null) assert.ok(rep.workSeconds.fast >= policy.minimumRepetitionSeconds - 1e-6);
          assert.ok(p.recoveryPace! > day.referencePace!);
        } else assert.equal(p.workRecoveryRatio, null);
      }
    }
  }
  assert.equal(plans, 192);
});

test('eight-kilometre VO2-like work cannot pass as 4 x 2000 at the same interval intensity', () => {
  const plan = createPreparation({ ...base, methodId: 'daniels' });
  const session = structuredClone(plan.weeks[1].days[0]) as unknown as TrainingSession;
  const rep = session.repetitions!;
  rep.count = 4; rep.distanceMeters = 2000; rep.referenceWorkSeconds = session.referencePace! * 2;
  rep.workSeconds = { fast: session.paceRange!.fast * 2, slow: session.paceRange!.slow * 2 };
  const work = session.segments.find(segment => segment.kind === 'run')!;
  const recovery = session.segments.find(segment => segment.kind === 'recover')!;
  session.segments = [session.segments[0], ...Array.from({ length: 4 }, (_, index) => [{ ...work, distanceKm: 2, durationSeconds: rep.referenceWorkSeconds }, ...(index < 3 ? [{ ...recovery }] : [])]).flat(), session.segments.at(-1)!];
  const policy = qualityPolicy(session.workout!, 'daniels');
  const audit = describePrescription(session, { policy, weeklyKm: 42, workBudgetKm: 42 * .08, paceBasis: 'recent' });
  assert.ok(audit.violations.some(reason => reason.includes('presupuesto')));
  assert.ok(audit.violations.some(reason => reason.includes('duración')));
});

test('Ritmo keeps pace within a stimulus, changes purpose in the specific phase and maintains it through taper', () => {
  const plan = createPreparation({ ...base, distanceKm: 42.195, goalSeconds: 12600, weeklyKm: 60, currentWeeklyKm: 60 });
  assert.equal(plan.weeks[0].days[0].workout!.kind, 'repetition');
  assert.equal(plan.weeks[2].days[0].workout!.kind, 'interval');
  const reference = plan.weeks[2].days[0].referencePace;
  for (const week of plan.weeks.slice(2, -1)) assert.equal(week.days[0].referencePace, reference);
  const specific = plan.weeks.find(week => week.stage === 'specific')!;
  assert.equal(specific.days[3].workout!.kind, 'race');
  for (const week of plan.weeks.slice(specific.number - 1)) assert.equal(week.days[3].referencePace, specific.days[3].referencePace);
  for (const week of plan.weeks.slice(0, -2)) close(week.totalKm, 60);
  assert.ok(plan.weeks.at(-2)!.totalKm < 60);
});

test('Ritmo 5K/10K specific work uses bounded intervals and matching recovery, never threshold breaks for long fast bouts', () => {
  for (const distanceKm of [5, 10]) for (const seconds of [2400, 3000, 3600]) {
    const plan = createPreparation({ ...base, distanceKm, goalSeconds: distanceKm * 300, fitness: { distanceKm: 10, seconds } });
    for (const week of plan.weeks.filter(week => week.stage === 'specific')) {
      const session = week.days[3], rep = session.repetitions!;
      assert.equal(session.workout!.kind, 'race');
      assert.equal(session.prescription!.stage, 'specific');
      assert.ok(rep.workSeconds.slow <= 300);
      assert.ok(rep.recoverySeconds >= rep.referenceWorkSeconds);
      assert.ok(session.prescription!.workKm <= week.totalKm * .08 + 1e-6);
    }
  }
});

test('new real performance recalibrates the plan; a faster wish alone changes neither work paces nor starting volume', () => {
  const original = createPreparation(base);
  const wish = createPreparation({ ...base, goalSeconds: 2400 });
  assert.deepEqual(original.weeks, wish.weeks.map((week, index) => index === wish.weeks.length - 1 ? { ...week, days: week.days.map((day, dayIndex) => dayIndex === 5 ? original.weeks[index].days[5] : day), totalKm: original.weeks[index].totalKm, totalSeconds: original.weeks[index].totalSeconds } : week));
  const fitter = createPreparation({ ...base, fitness: { distanceKm: 10, seconds: 2700 } });
  assert.ok(fitter.paces.interval.fast < original.paces.interval.fast);
  close(fitter.weeks[0].totalKm, original.weeks[0].totalKm);
});

test('Ritmo uses actual weekly volume and long/support runs have distinct dose and purpose without fake faster paces', () => {
  assert.equal(defaults.methodId, 'ritmo');
  assert.equal(getVolumeReference('ritmo', 42.195, { currentWeeklyKm: 52 }).weeklyKm, 52);
  const plan = createPreparation(base);
  const week = plan.weeks[0];
  for (const day of [1, 4]) {
    assert.ok(week.days[5].distanceKm > week.days[day].distanceKm);
    assert.ok(week.days[5].durationSeconds > week.days[day].durationSeconds);
    assert.notEqual(week.days[5].endurance!.purpose, week.days[day].endurance!.purpose);
  }
  assert.deepEqual(plan.paces.medium, plan.paces.easy);
  const html = renderPaces(plan, 'runs');
  assert.match(html, /Rodajes programados/);
  assert.match(html, new RegExp(`${week.days[5].distanceKm.toFixed(1).replace('.', '\\.')}`));
  assert.doesNotMatch(html, /8 km continuos|12 km continuos/);
});

test('pace tabs show the matching actual session; incompatible conversions are excluded from table rows', () => {
  const plan = createPreparation({ ...base, methodId: 'daniels' });
  const html = renderPaces(plan, 'long', 2);
  assert.match(html, /Calienta/); assert.match(html, /Entre los tramos/); assert.match(html, /Termina/);
  assert.match(html, /recuperación total/); assert.match(html, /trabajo\/pausa/);
  const table = html.split('<tbody>')[1].split('</tbody>')[0];
  assert.match(table, /1,000 m/);
  assert.doesNotMatch(table, /1,200 m|1,600 m|2,000 m/);
  assert.doesNotMatch(table, /\/km/);
  const speed = renderPaces(plan, 'short');
  assert.match(speed, /Rapidez y técnica/);
  assert.doesNotMatch(speed.split('<tbody>')[1].split('</tbody>')[0], /500 m|600 m/);
  assert.match(renderPaces(plan, 'long', 1), /no está programada/);
  assert.match(renderPaces(plan, 'tempo', 2), /Resistencia sostenida/);
});

test('slower 5K-specific conversions retain valid 800m bouts instead of an empty or overlong kilometre table', () => {
  const plan = createPreparation({ ...base, distanceKm: 5, goalSeconds: 1800, fitness: { distanceKm: 10, seconds: 3600 } });
  const week = plan.weeks.find(week => week.stage === 'specific')!;
  const html = renderPaces(plan, 'tempo', week.number);
  const table = html.split('<tbody>')[1].split('</tbody>')[0];
  assert.match(table, /800 m/);
  assert.doesNotMatch(table, /1,000 m|2,000 m/);
  assert.match(html, /Intervalos específicos de competición/);
});

test('observed official V.O2 repetition timings remain within one second in actual sessions, separate from synthetic plan validation', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./official-reference.json', import.meta.url), 'utf8')).cases;
  for (const race of fixtures) {
    const plan = createPreparation({ ...base, methodId: 'daniels', distanceKm: race.distanceKm, goalSeconds: race.seconds, fitness: { distanceKm: race.distanceKm, seconds: race.seconds } });
    const session = plan.weeks[0].days[0];
    assert.equal(session.repetitions!.distanceMeters, 400);
    assert.ok(Math.abs(Math.round(session.repetitions!.referenceWorkSeconds) - race.repetition400) <= 1);
  }
});

test('continuous FIRST and Hansons work never acquire fake breaks or a work-rest ratio', () => {
  for (const methodId of ['first', 'hansons'] as const) {
    const plan = createPreparation({ ...base, methodId });
    for (const week of plan.weeks) {
      const session = week.days[3];
      assert.equal(session.prescription!.recoveryCount, 0);
      assert.equal(session.prescription!.workRecoveryRatio, null);
      assert.doesNotMatch(renderSession(session, week.number), /trabajo\/pausa/);
    }
  }
});

test('recovery duration depends on the chosen stimulus and carries explicit source attribution', () => {
  const plan = createPreparation({ ...base, methodId: 'daniels' });
  const speed = plan.weeks[0].days[0], interval = plan.weeks[1].days[0];
  assert.ok(speed.repetitions!.recoverySeconds >= speed.repetitions!.referenceWorkSeconds * 2);
  assert.ok(interval.repetitions!.recoverySeconds >= interval.repetitions!.referenceWorkSeconds);
  assert.ok(interval.repetitions!.recoverySeconds < interval.repetitions!.referenceWorkSeconds + 15);
  assert.match(interval.prescription!.recoveryRule, /igual duración/);
  assert.match(interval.prescription!.loadSource, /vdoto2/);
  const mcmillanThreshold = createPreparation({ ...base, methodId: 'mcmillan' }).weeks[0].days[3];
  assert.equal(mcmillanThreshold.repetitions!.recoverySeconds, 60);
  assert.match(mcmillanThreshold.prescription!.recoveryRule, /60 s/);
  assert.doesNotMatch(mcmillanThreshold.prescription!.recoveryRule, /igual duración/);
  assert.match(createCalculator(base).series.shortProfile.intensity, /sin esprint máximo/);
  close(referencePace(interval.workout!.pace), interval.referencePace!);
});
