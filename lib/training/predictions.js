// Independent race equivalences. No goal, method or training state is mutated.
import formulas from './vendor/vdot-runner.mjs';

export const RACE_DISTANCES = Object.freeze([5, 10, 21.0975, 42.195]);
export const PREDICTION_MODELS = Object.freeze([
  { id: 'daniels', name: 'Daniels / Gilbert', explanation: 'Busca marcas con el mismo nivel de rendimiento estimado (VDOT). Son equivalencias fisiológicas, no una promesa de resultado.', source: 'https://support.vdoto2.com/2022/03/equivalent-performances/' },
  { id: 'riegel', name: 'Riegel · variante 1.06', explanation: 'Relaciona tiempo y distancia con un factor de fatiga fijo de 1.06. Es una variante habitual; tu resistencia individual puede ser distinta.', source: 'https://link.springer.com/article/10.1007/s00421-023-05274-5' },
]);

export function equivalentPerformances(performance, modelId = 'daniels') {
  if (!PREDICTION_MODELS.some(model => model.id === modelId)) throw new Error('Elige un modelo de equivalencias válido.');
  if (!performance || !RACE_DISTANCES.includes(performance.distanceKm) || typeof performance.seconds !== 'number' || !Number.isFinite(performance.seconds) || performance.seconds <= 0) throw new Error('Introduce una distancia y un tiempo válidos.');
  const vdot = formulas.vdotFromRace(performance.distanceKm * 1000, performance.seconds);
  if (!Number.isFinite(vdot) || vdot < 15 || vdot > 100) throw new Error('El tiempo queda fuera del rango de cálculo. Revisa horas, minutos y segundos.');
  return RACE_DISTANCES.map(distanceKm => {
    const seconds = distanceKm === performance.distanceKm ? performance.seconds : modelId === 'daniels'
      ? formulas.predictTimeDaniels(distanceKm * 1000, vdot)
      : formulas.predictTimeRiegel(performance.distanceKm * 1000, performance.seconds, distanceKm * 1000, 1.06);
    return { distanceKm, seconds, pace: seconds / distanceKm };
  });
}

export function predictFrom10K(seconds, modelId = 'daniels') {
  return equivalentPerformances({ distanceKm: 10, seconds }, modelId);
}
