// Retrospective reanalysis of published individual records; never synthetic fixtures.
// node scripts/audit-predictions.mjs /tmp/vickers.json
import { readFileSync } from 'node:fs';
import { equivalentPerformances } from '../lib/training/predictions.js';
import { forecastRaces } from '../lib/training/forecast.js';

const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const pairs = rows.filter(row => row.group === 3 && row.adjusted === 1 && row.cohort3 === 1);
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const results = [];
for (const row of pairs) {
  const races = ['k5', 'm5', 'k10', 'm10', 'mh'].map(prefix => ({ distanceKm: row[`${prefix}_d`] / 1000, seconds: row[`${prefix}_ti_adj`] })).filter(race => race.distanceKm > 0 && race.seconds > 0).sort((a, b) => b.distanceKm - a.distanceKm);
  const predictions = {};
  for (const model of ['daniels', 'riegel', 'cameron']) predictions[model] = equivalentPerformances(races[0], model)[3].seconds;
  predictions.publishedVickers1 = row.model1_time * 60;
  predictions.publishedVickers2 = row.model2_time * 60;
  predictions.ritmoAutomatic = forecastRaces({ performance: races[0], secondPerformance: races[1], weeklyKm: row.typical * 1.609344 }).rows[3].seconds;
  results.push({ actual: row.mf_ti_adj, predictions });
}
const report = {};
for (const model of ['daniels', 'riegel', 'cameron', 'publishedVickers1', 'publishedVickers2', 'ritmoAutomatic']) {
  const valid = results.filter(row => Number.isFinite(row.predictions[model]) && row.predictions[model] > 0);
  const errors = valid.map(row => (row.predictions[model] - row.actual) / 60);
  report[model] = { n: valid.length, unavailable: results.length - valid.length,
    maeMinutes: mean(errors.map(Math.abs)), biasPredictedMinusActualMinutes: mean(errors), rmseMinutes: Math.sqrt(mean(errors.map(error => error ** 2))),
    mapePercent: mean(valid.map(row => Math.abs(row.predictions[model] / row.actual - 1) * 100)) };
}
console.log(JSON.stringify({ sourceRows: rows.length, protocol: 'group=3,adjusted=1,cohort3=1; source/target adjusted; no refitting', note: 'Published Vickers columns are the original unrestricted formulas. Ritmo Automatic includes explicit applicability guards and fallback; these are point errors, not prediction-interval coverage.', report }, null, 2));
