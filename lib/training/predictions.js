// Independent race equivalences. No goal, method or training state is mutated.
import formulas from './vendor/vdot-runner.mjs';

export const RACE_DISTANCES = Object.freeze([5, 10, 21.0975, 42.195]);
export const PREDICTION_MODELS = Object.freeze([
  { id: 'daniels', name: 'Daniels / Gilbert', explanation: 'Busca marcas con el mismo nivel de rendimiento estimado (VDOT). Son equivalencias fisiológicas, no una promesa de resultado.', source: 'https://support.vdoto2.com/2022/03/equivalent-performances/' },
  { id: 'riegel', name: 'Riegel · variante 1.06', explanation: 'Relaciona tiempo y distancia con un factor de fatiga fijo de 1.06. Es una variante habitual; tu resistencia individual puede ser distinta.', source: 'https://link.springer.com/article/10.1007/s00421-023-05274-5' },
  { id: 'cameron', name: 'Cameron', explanation: 'Usa una curva cuya corrección cambia con la distancia. Contrastada con el código abierto sportanalytics; no mide tu resistencia individual.', source: 'https://docs.rs/sportanalytics/0.2.0/src/sportanalytics/running/predict.rs.html#236-257' },
]);

export function validatePerformance(performance) {
  if (!performance || typeof performance.distanceKm !== 'number' || !Number.isFinite(performance.distanceKm) || performance.distanceKm < 1.5 || performance.distanceKm > 42.195 || typeof performance.seconds !== 'number' || !Number.isFinite(performance.seconds) || performance.seconds <= 0) throw new Error('Introduce una distancia entre 1.5 y 42.195 km y un tiempo válido.');
  const vdot = formulas.vdotFromRace(performance.distanceKm * 1000, performance.seconds);
  if (!Number.isFinite(vdot) || vdot < 15 || vdot > 100) throw new Error('El tiempo queda fuera del rango de cálculo. Revisa distancia, horas, minutos y segundos.');
  return vdot;
}

export function calibratedExponent(first, second) {
  validatePerformance(first);
  validatePerformance(second);
  if (first.distanceKm === second.distanceKm) throw new Error('Para ajustar la resistencia usa dos distancias distintas.');
  const exponent = Math.log(second.seconds / first.seconds) / Math.log(second.distanceKm / first.distanceKm);
  // Restrict to a slowing or constant average pace; reject incompatible race records.
  if (!Number.isFinite(exponent) || exponent < 1 || exponent > 1.3) throw new Error('Las dos marcas no forman una curva de resistencia válida. Revisa tiempos y distancias; usa carreras recientes a un esfuerzo similar.');
  return exponent;
}

export function equivalentPerformances(performance, modelId = 'daniels', secondPerformance) {
  if (modelId === 'personal') {
    const exponent = calibratedExponent(performance, secondPerformance);
    return RACE_DISTANCES.map(distanceKm => {
      const seconds = distanceKm === performance.distanceKm ? performance.seconds : formulas.predictTimeRiegel(performance.distanceKm * 1000, performance.seconds, distanceKm * 1000, exponent);
      return { distanceKm, seconds, pace: seconds / distanceKm };
    });
  }
  if (!PREDICTION_MODELS.some(model => model.id === modelId)) throw new Error('Elige un modelo de equivalencias válido.');
  const vdot = validatePerformance(performance);
  const cameronFactor = meters => 13.49681 - .000030363 * meters + 835.7114 / meters ** .7905;
  return RACE_DISTANCES.map(distanceKm => {
    const seconds = distanceKm === performance.distanceKm ? performance.seconds : modelId === 'daniels'
      ? formulas.predictTimeDaniels(distanceKm * 1000, vdot)
      : modelId === 'cameron' ? performance.seconds * distanceKm / performance.distanceKm * cameronFactor(performance.distanceKm * 1000) / cameronFactor(distanceKm * 1000)
      : formulas.predictTimeRiegel(performance.distanceKm * 1000, performance.seconds, distanceKm * 1000, 1.06);
    return { distanceKm, seconds, pace: seconds / distanceKm };
  });
}

export function predictFrom10K(seconds, modelId = 'daniels') {
  return equivalentPerformances({ distanceKm: 10, seconds }, modelId);
}
