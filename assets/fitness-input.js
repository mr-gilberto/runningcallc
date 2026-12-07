import { validatePerformance } from '../lib/training/predictions.js';

export function readTrainingFitness(fields, today = new Date().toLocaleDateString('en-CA')) {
  const part = (value, max, label, optional = false) => {
    const text = String(value ?? '').trim();
    const number = optional && !text ? 0 : text ? Number(text) : NaN;
    if (!Number.isInteger(number) || number < 0 || number > max) throw new Error(`${label}: introduce un valor entre 0 y ${max}.`);
    return number;
  };
  const performance = { distanceKm: Number(fields.fitnessDistance), seconds: part(fields.fitnessMinutes, 1440, 'Minutos de tu marca') * 60 + part(fields.fitnessSeconds, 59, 'Segundos de tu marca', true) };
  if (![5, 10, 21.0975, 42.195].includes(performance.distanceKm)) throw new Error('Elige la distancia de tu marca actual.');
  validatePerformance(performance);
  if (fields.fitnessDate) {
    const stamp = Date.parse(`${fields.fitnessDate}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.fitnessDate) || !Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== fields.fitnessDate || fields.fitnessDate > today) throw new Error('Revisa la fecha de tu marca actual.');
  }
  return performance;
}
