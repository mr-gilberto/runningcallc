import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { forecastRaces, vickersMarathon, valenciaMarathon, predictHalfFromCooper, estimateCriticalSpeed } from '../lib/training/forecast.js';
import { readTrainingFitness } from '../assets/fitness-input.js';
import { createCalculator } from '../lib/training/calculator.js';
import { getVolumeReference, startingVolume } from '../lib/training/volume.js';
import { renderForecast } from '../assets/forecast-view.js';

const recent = { performance: { distanceKm: 10, seconds: 3000 }, raceDate: '2026-12-01', today: '2026-12-07' };

test('published Vickers supplemental predictions reproduce independently recorded workbook values', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./forecast-published.json', import.meta.url), 'utf8'));
  for (const row of fixtures) {
    assert.ok(Math.abs(vickersMarathon(row.first, row.weeklyKm) - row.publishedOneSeconds) < .005);
    assert.ok(Math.abs(vickersMarathon(row.first, row.weeklyKm, row.second) - row.publishedTwoSeconds) < .005);
  }
  // Numeric reproduction is not a new race-outcome validation.
});

test('automatic marathon selects research from actual volume; without data it remains an equivalence', () => {
  const base = forecastRaces(recent);
  assert.equal(base.rows[3].model, 'cameron');
  assert.equal(base.rows[3].kind, 'equivalence');
  const actual = forecastRaces({ ...recent, weeklyKm: 50 });
  assert.equal(actual.rows[3].model, 'vickers1');
  assert.equal(actual.rows[3].kind, 'forecast');
  assert.ok(actual.rows[3].seconds! > base.rows[3].seconds!);
  assert.equal(actual.rows[1].kind, 'observed');
  assert.equal(actual.rows[1].seconds, 3000);
  assert.equal(actual.rows[1].range, null);
  assert.equal(actual.rows[3].range?.n, 310);
});

test('research selection uses comparable second races and falls back from unstable pairs', () => {
  const result = forecastRaces({ ...recent, weeklyKm: 50, secondPerformance: { distanceKm: 5, seconds: 1440 }, secondDate: '2026-11-10' });
  assert.equal(result.rows[3].model, 'vickers2');
  assert.equal(result.rows[0].kind, 'observed');
  const unstable = forecastRaces({ ...recent, weeklyKm: 50, secondPerformance: { distanceKm: 10.2, seconds: 3063 } });
  assert.equal(unstable.rows[3].model, 'vickers1');
  assert.match(unstable.rows[3].warnings.join(' '), /próximas/);
  assert.throws(() => vickersMarathon(recent.performance, 50, { distanceKm: 10.2, seconds: 3063 }));
});

test('Valencia applies seconds and sex correctly and missing required data is explicit', () => {
  const half = { distanceKm: 21.0975, seconds: 5400 };
  assert.equal(valenciaMarathon(half, 'female'), -701.85 + 2.28 * 5400);
  assert.equal(valenciaMarathon(half, 'male'), -701.85 + 2.28 * 5400 + 329.59);
  assert.equal(forecastRaces({ performance: half, sex: 'female' }).rows[3].model, 'valencia');
  assert.equal(forecastRaces({ ...recent, model: 'valencia' }).rows[3].kind, 'unavailable');
});

test('ranges are historical references only inside source, time and volume support', () => {
  assert.equal(forecastRaces({ performance: { distanceKm: 3, seconds: 900 } }).rows[3].range, null);
  assert.equal(forecastRaces({ performance: { distanceKm: 21.0975, seconds: 3600 }, sex: 'male' }).rows[3].range, null);
  assert.equal(forecastRaces({ ...recent, weeklyKm: 160 }).rows[3].range, null);
  const row = forecastRaces({ ...recent, performance: { distanceKm: 10, seconds: 2700 }, weeklyKm: 50 }).rows[3];
  assert.ok(row.range!.low < row.seconds! && row.range!.high > row.seconds!);
  const view = renderForecast(forecastRaces({ ...recent, weeklyKm: 50 }));
  assert.match(view, /no una probabilidad individual validada/);
  assert.doesNotMatch(view, /95%|garantizado/);
});

test('source selection matches range protocol rather than preferring a closer longer race', () => {
  const result = forecastRaces({ performance: { distanceKm: 5, seconds: 1500 }, secondPerformance: { distanceKm: 16.09, seconds: 5000 } });
  assert.equal(result.rows[1].seconds, 1500 * 2 ** 1.06);
});

test('dates and extreme mileage cannot silently imply current fitness or impossible marathon pace', () => {
  assert.throws(() => forecastRaces({ ...recent, raceDate: '2026-12-08' }), /futuro/);
  assert.throws(() => forecastRaces({ ...recent, raceDate: '2026-02-30' }), /fecha/);
  assert.match(forecastRaces({ ...recent, raceDate: '2025-01-01' }).warnings.join(' '), /seis meses/);
  assert.equal(forecastRaces({ ...recent, weeklyKm: 300 }).rows[3].kind, 'unavailable');
  assert.throws(() => vickersMarathon(recent.performance, 190), /más rápido/);
});

test('field tests keep their published units and never invent a CS marathon coefficient', () => {
  assert.equal(predictHalfFromCooper(2800).seconds, (205.6272 - .0356 * 2800) * 60);
  assert.throws(() => predictHalfFromCooper(1000));
  assert.throws(() => predictHalfFromCooper(5000));
  // Synthetic linear efforts: D=200+4t. This verifies math, not race accuracy.
  const cs = estimateCriticalSpeed([{ distanceM: 400, seconds: 50 }, { distanceM: 800, seconds: 150 }, { distanceM: 5000, seconds: 1200 }]);
  assert.ok(Math.abs(cs.speedMs - 4) < 1e-12); assert.ok(Math.abs(cs.dPrimeM - 200) < 1e-9); assert.ok(Math.abs(cs.rSquared - 1) < 1e-12);
  assert.equal('marathonSeconds' in cs, false);
  assert.throws(() => estimateCriticalSpeed([{ distanceM: 400, seconds: 1 }, { distanceM: 800, seconds: 2 }, { distanceM: 5000, seconds: 3 }]));
});

test('empty recent-race seconds equal zero and errors identify fitness fields', () => {
  assert.deepEqual(readTrainingFitness({ fitnessDistance: '10', fitnessMinutes: '50', fitnessSeconds: '' }), { distanceKm: 10, seconds: 3000 });
  assert.throws(() => readTrainingFitness({ fitnessDistance: '10', fitnessMinutes: '50', fitnessSeconds: '60' }), /Segundos de tu marca/);
  assert.throws(() => readTrainingFitness({ fitnessDistance: '10', fitnessMinutes: '50', fitnessSeconds: '', fitnessDate: '2026-02-30' }, '2026-12-07'), /fecha/);
});

test('goal-only McMillan mileage no longer increases from a faster wish and actual base caps the start', () => {
  const weekly = [10800, 14400].map(goalSeconds => {
    const calculator = createCalculator({ distanceKm: 42.195, goalSeconds, methodId: 'mcmillan' });
    return getVolumeReference('mcmillan', 42.195, { paces: calculator.paces, paceBasis: calculator.paceBasis }).weeklyKm;
  });
  assert.equal(weekly[0], weekly[1]);
  assert.deepEqual(startingVolume(60, 40), { weeklyKm: 40, limited: true });
  assert.deepEqual(startingVolume(35, 60), { weeklyKm: 35, limited: false });
});
