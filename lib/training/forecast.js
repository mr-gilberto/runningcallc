// Race prognosis is independent of training goals and planned mileage.
import { equivalentPerformances, validatePerformance, calibratedExponent, RACE_DISTANCES } from './predictions.js';
import { observedRange } from './forecast-evidence.js';

export const FORECAST_SOURCES = Object.freeze({
  vickers: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5000509/',
  valencia: 'https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1718298/full',
  cooper: 'https://pubmed.ncbi.nlm.nih.gov/32000136/',
  criticalSpeed: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7664951/',
});

export function vickersMarathon(first, weeklyKm, second) {
  validatePerformance(first);
  if (first.distanceKm < 5 || first.distanceKm > 21.0975) throw new Error('Vickers necesita una marca de 5 km a medio maratón.');
  if (!Number.isFinite(weeklyKm) || weeklyKm < 10 * 1.609344 || weeklyKm > 120 * 1.609344) throw new Error('Vickers se ajustó con 16.1–193.1 km semanales. Tu volumen queda fuera: no extrapolamos un pronóstico con este modelo.');
  const miles = weeklyKm / 1.609344;
  if (!second) {
    const riegelTime = first.seconds * (42.195 / first.distanceKm) ** 1.07;
    const velocity = .16018617 + .83076202 * (42195 / riegelTime) + .06423826 * (miles / 10);
    const seconds = 42195 / velocity;
    if (seconds / 42.195 < first.seconds / first.distanceKm) throw new Error('La combinación de marca y volumen daría un maratón más rápido por km que tu carrera corta. Revisa esfuerzo y kilometraje; no mostramos ese pronóstico.');
    return seconds;
  }
  validatePerformance(second);
  if (second.distanceKm < 5 || second.distanceKm > 21.0975) throw new Error('Las dos marcas de Vickers deben estar entre 5 km y medio maratón.');
  const longer = first.distanceKm > second.distanceKm ? first : second;
  const shorter = longer === first ? second : first;
  // A product stability guard, not a published physiological threshold.
  if (longer.distanceKm / shorter.distanceKm < 1.25) throw new Error('Las distancias son demasiado próximas para ajustar la resistencia. Usa, por ejemplo, 5K y 10K o 10K y medio.');
  const exponent = calibratedExponent(shorter, longer);
  const marathonExponent = 1.4510756 - .23797948 * exponent - .01410023 * (miles / 10);
  if (marathonExponent < 1) throw new Error('Estas marcas y volumen producen una extrapolación incompatible con perder velocidad al aumentar la distancia. Usa una marca máxima comparable o el modelo de una marca.');
  return longer.seconds * (42.195 / longer.distanceKm) ** marathonExponent;
}

export function valenciaMarathon(half, sex) {
  validatePerformance(half);
  if (half.distanceKm !== 21.0975 || !['female', 'male'].includes(sex)) throw new Error('Valencia necesita un medio maratón y el sexo utilizado por el estudio.');
  return -701.85 + 2.28 * half.seconds + (sex === 'male' ? 329.59 : 0);
}

function dateWarnings(date, today, label) {
  if (!date) return [`${label}: sin fecha; no podemos comprobar si representa tu condición actual.`];
  const stamp = Date.parse(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) throw new Error('Revisa la fecha de la marca.');
  const age = (Date.parse(`${today}T23:59:59Z`) - stamp) / 86400000;
  if (age < 0) throw new Error('La fecha de una marca realizada no puede estar en el futuro.');
  return age > 180 ? [`${label}: tiene más de seis meses. No aplicamos una corrección automática por antigüedad.`] : [];
}

export function forecastRaces(input) {
  const { performance, secondPerformance, weeklyKm, sex, model = 'auto', raceDate, secondDate } = input;
  validatePerformance(performance);
  const today = input.today ?? new Date().toLocaleDateString('en-CA');
  const warnings = dateWarnings(raceDate, today, 'Marca principal');
  const races = [performance];
  if (secondPerformance) {
    validatePerformance(secondPerformance);
    warnings.push(...dateWarnings(secondDate, today, 'Segunda marca'));
    if (secondPerformance.distanceKm === performance.distanceKm) throw new Error('Usa dos distancias distintas para aportar información de resistencia.');
    races.push(secondPerformance);
  }
  if (weeklyKm !== undefined && (!Number.isFinite(weeklyKm) || weeklyKm <= 0 || weeklyKm > 300)) throw new Error('Revisa el kilometraje realmente realizado. No uses aquí el volumen del plan futuro.');
  const eligible = races.filter(race => race.distanceKm >= 5 && race.distanceKm <= 21.0975).sort((a, b) => b.distanceKm - a.distanceKm);
  const half = races.find(race => race.distanceKm === 21.0975);
  let pairError = '';
  if (eligible.length === 2 && weeklyKm) {
    try { vickersMarathon(eligible[0], weeklyKm, eligible[1]); }
    catch (error) { pairError = error.message; }
  }
  const validModels = ['auto', 'vickers1', 'vickers2', 'valencia'];
  if (!validModels.includes(model)) throw new Error('Elige un modelo de pronóstico válido.');
  const rows = RACE_DISTANCES.map(distanceKm => {
    const measured = races.find(race => race.distanceKm === distanceKm);
    if (measured) return { distanceKm, seconds: measured.seconds, pace: measured.seconds / distanceKm, kind: 'observed', model: 'observed', name: 'Tu resultado registrado', range: null, warnings: [] };
    // Match the published reanalysis: longest shorter race, otherwise shortest longer race.
    const shorterRaces = races.filter(race => race.distanceKm < distanceKm).sort((a, b) => b.distanceKm - a.distanceKm);
    const basis = shorterRaces[0] ?? [...races].sort((a, b) => a.distanceKm - b.distanceKm)[0];
    let selected = 'riegel';
    let name = 'Equivalencia · Riegel 1.06';
    let kind = 'equivalence';
    let seconds = equivalentPerformances(basis, 'riegel').find(row => row.distanceKm === distanceKm).seconds;
    let source = 'https://link.springer.com/article/10.1007/s00421-023-05274-5';
    const rowWarnings = [];
    if (distanceKm === 42.195) {
      selected = model === 'auto' ? weeklyKm && eligible.length ? eligible.length === 2 && !pairError ? 'vickers2' : 'vickers1' : half && ['female', 'male'].includes(sex) ? 'valencia' : 'cameron' : model;
      try {
        if (selected === 'vickers1' || selected === 'vickers2') {
          if (!eligible.length || !weeklyKm) throw new Error('Para Vickers añade una marca de 5K a medio y tu kilometraje real.');
          if (selected === 'vickers2' && eligible.length < 2) throw new Error('Vickers con dos marcas necesita dos resultados de distinta distancia.');
          seconds = vickersMarathon(eligible[0], weeklyKm, selected === 'vickers2' ? eligible[1] : undefined);
          name = selected === 'vickers2' ? 'Vickers · dos marcas + km reales' : 'Vickers · una marca + km reales';
          source = FORECAST_SOURCES.vickers;
          kind = 'forecast';
          if (weeklyKm < 40) rowWarnings.push('La validación comparativa tiene pocos corredores por debajo de 40 km/semana. La incertidumbre puede ser mayor.');
          if (weeklyKm < (selected === 'vickers1' ? 10 : 12) * 1.609344 || weeklyKm > (selected === 'vickers1' ? 103 : 100) * 1.609344) rowWarnings.push('Tu volumen está fuera del rango de la muestra usada para los márgenes: no mostramos un rango para este caso.');
          if (pairError && model === 'auto') rowWarnings.push(`Usamos una marca: ${pairError}`);
        } else if (selected === 'valencia') {
          if (!half) throw new Error('Para Valencia añade una marca real de medio maratón.');
          seconds = valenciaMarathon(half, sex);
          name = 'Valencia · medio maratón previo';
          source = FORECAST_SOURCES.valencia;
          kind = 'forecast';
          rowWarnings.push('Estudiado con el medio de Valencia seis semanas antes del maratón. Otro recorrido o preparación puede cambiar el resultado.');
          if (seconds < 180 * 60) rowWarnings.push('El estudio obtuvo peor precisión que VDOT en las categorías por debajo de tres horas. Contrasta también las equivalencias.');
        } else {
          seconds = equivalentPerformances(basis, 'cameron').find(row => row.distanceKm === distanceKm).seconds;
          name = 'Equivalencia · Cameron';
          source = 'https://github.com/GunnarKarlsson/sportanalytics/blob/dc82990ac14ee941b21e6a3ab16c22335a9986da/src/running/predict.rs';
          rowWarnings.push('Aún es una equivalencia. Añade kilometraje real para un pronóstico con Vickers, o medio reciente y sexo para Valencia.');
        }
      } catch (error) {
        return { distanceKm, seconds: null, pace: null, kind: 'unavailable', model: selected, name: 'Faltan datos para este modelo', range: null, source, warnings: [error.message] };
      }
    }
    const supportedBasis = basis.distanceKm >= 5 && basis.distanceKm <= 21.0975;
    const rangeBasis = selected.startsWith('vickers') ? eligible[0]?.distanceKm : selected === 'valencia' ? half?.distanceKm : basis.distanceKm;
    const rangeTime = selected.startsWith('vickers') ? eligible[0]?.seconds : selected === 'valencia' ? half?.seconds : basis.seconds;
    const volumeInRange = !selected.startsWith('vickers') || weeklyKm >= (selected === 'vickers1' ? 10 : 12) * 1.609344 && weeklyKm <= (selected === 'vickers1' ? 103 : 100) * 1.609344;
    const range = (supportedBasis || kind === 'forecast') && volumeInRange ? observedRange(selected, distanceKm, seconds, rangeBasis, rangeTime, weeklyKm) : null;
    if (!range && seconds && kind !== 'observed') rowWarnings.push('No hay un rango respaldado para esta distancia, marca o volumen. No extrapolamos los márgenes del estudio.');
    return { distanceKm, seconds, pace: seconds / distanceKm, kind, model: selected, name, source, range, warnings: rowWarnings };
  });
  return { rows, warnings, basis: performance, weeklyKm: weeklyKm ?? null };
}

export function predictHalfFromCooper(meters) {
  if (!Number.isFinite(meters) || meters < 1000 || meters > 5000) throw new Error('Introduce los metros reales de un Cooper de 12 minutos (límite de la app: 1,000–5,000 m).');
  const seconds = (205.6272 - .0356 * meters) * 60;
  if (seconds < 70 * 60 || seconds > 141 * 60 || seconds / 21.0975 < 720000 / meters) throw new Error('La ecuación extrapolaría fuera del perfil estudiado o daría un medio más rápido por km que tu Cooper máximo. No mostramos ese resultado.');
  const warnings = ['Estudio de 198 recreativos; validación interna. Error estándar 5.19 min, no un margen individual de ±5.19 min.'];
  if (seconds < 80 * 60 || seconds > 120 * 60) warnings.push('El estudio observó mayor sesgo en los extremos de rendimiento. Interpreta este resultado con cautela.');
  return { distanceKm: 21.0975, seconds, pace: seconds / 21.0975, source: FORECAST_SOURCES.cooper, warnings };
}

export function estimateCriticalSpeed(efforts) {
  if (!Array.isArray(efforts) || efforts.length < 3 || efforts.length > 6) throw new Error('Usa al menos tres mejores esfuerzos de distinta distancia.');
  const allowed = [400, 800, 1000, 1500, 3000, 5000];
  if (efforts.some(e => !allowed.includes(e.distanceM) || !Number.isFinite(e.seconds) || e.seconds <= 0) || new Set(efforts.map(e => e.distanceM)).size !== efforts.length) throw new Error('Revisa las distancias y los tiempos de los esfuerzos.');
  const sorted = [...efforts].sort((a, b) => a.distanceM - b.distanceM);
  if (sorted.some(e => e.distanceM / e.seconds > 15 || e.distanceM / e.seconds < .5)) throw new Error('Revisa las unidades: alguno de los esfuerzos tiene una velocidad fuera del límite de entrada de la app.');
  if (sorted.some((e, i) => i && e.seconds <= sorted[i - 1].seconds)) throw new Error('Una distancia mayor debe durar más. Usa mejores esfuerzos comparables.');
  const n = sorted.length, meanT = sorted.reduce((sum, e) => sum + e.seconds, 0) / n, meanD = sorted.reduce((sum, e) => sum + e.distanceM, 0) / n;
  const ssT = sorted.reduce((sum, e) => sum + (e.seconds - meanT) ** 2, 0);
  const cs = sorted.reduce((sum, e) => sum + (e.seconds - meanT) * (e.distanceM - meanD), 0) / ssT;
  const dPrime = meanD - cs * meanT;
  const ssD = sorted.reduce((sum, e) => sum + (e.distanceM - meanD) ** 2, 0);
  const residual = sorted.reduce((sum, e) => sum + (e.distanceM - dPrime - cs * e.seconds) ** 2, 0);
  if (!Number.isFinite(cs) || cs <= 0 || dPrime < 0 || dPrime > 1500) throw new Error('Los esfuerzos no forman un ajuste interpretable. Revisa esfuerzo, unidades y condiciones.');
  return { speedMs: cs, pace: 1000 / cs, dPrimeM: dPrime, rSquared: 1 - residual / ssD, source: FORECAST_SOURCES.criticalSpeed, warnings: ['El ajuste describe estos esfuerzos; R² no mide precisión de carrera. No convertimos CS en ritmo de maratón: faltan coeficientes publicados reproducibles para hacerlo.'] };
}
