import { getMethod } from './methods.js';
import { referencePace } from './pacing.js';
import { selectVolumeLevel } from './volume-levels.js';
import { formatPace } from './format.js';

// Neutral app fallback only where no single applicable author mileage was verified.
// Never invent different kilometre targets merely to distinguish coach names.
const GENERAL_REFERENCE = [35, 42, 48, 60];

export function getVolumeReference(methodId, distanceKm, options = {}) {
  const method = getMethod(methodId);
  if (![5, 10, 21.0975, 42.195].includes(distanceKm)) throw new Error('Elige una distancia de carrera válida.');
  const index = distanceKm === 5 ? 0 : distanceKm === 10 ? 1 : distanceKm < 30 ? 2 : 3;
  const level = selectVolumeLevel(methodId, distanceKm, options.levelId);
  if (methodId === 'ritmo') {
    const actual = options.currentWeeklyKm;
    if (actual !== undefined && (!Number.isFinite(actual) || actual < 8 || actual > 250)) throw new Error('Revisa tu volumen semanal real.');
    return {
      weeklyKm: actual ?? GENERAL_REFERENCE[index], attribution: 'adapted', label: actual === undefined ? 'Ritmo · referencia provisional' : 'Ritmo · tu base real',
      explanation: actual === undefined ? 'Falta tu volumen habitual. Esta cifra es un ejemplo de partida de la app, no kilómetros óptimos calculados por PubMed. Introduce los kilómetros que ya corres para individualizar la base; elegir una meta más rápida no la aumenta.' : `Partimos de tus ${actual} km realmente realizados. No aumentamos automáticamente esa base por semana ni por elegir una meta más rápida. Las semanas de descarga reducen trabajo de calidad y el taper reduce kilómetros.`,
      source: { title: 'Reglas, evidencia y límites del método Ritmo', url: './docs/SERIES-AUDIT.md' }
    };
  }
  if (methodId === 'mcmillan' && options.paces && options.paceBasis !== 'goal') {
    const days = options.daysPerWeek ?? 5;
    if (![5, 6].includes(days)) throw new Error('Selecciona cinco o seis días para calcular el volumen por duración.');
    const regular = (level.regularMinutes[0] + level.regularMinutes[1]) / 2;
    const long = (level.longMinutes[0] + level.longMinutes[1]) / 2;
    const easyPace = referencePace(options.paces.easy);
    const longPace = referencePace(options.paces.long);
    const weeklyKm = Number(((days - 1) * regular * 60 / easyPace + long * 60 / longPace).toFixed(1));
    return {
      weeklyKm, attribution: 'derived', label: `Calculado desde McMillan · ${level.name}`,
      explanation: `Cuenta: ${days - 1} rodajes × ${regular} min a ${formatPace(easyPace)}, más ${long} min a ${formatPace(longPace)} = ${weeklyKm} km/sem. Usamos el centro de las duraciones publicadas y el mínimo del largo cuando dice «al menos». La conversión utiliza tu marca real, no el tiempo que deseas conseguir. Es una conversión propia, no kilómetros prescritos ni la calculadora oficial. El plan reparte esa base en tus sesiones.`,
      source: { title: 'Niveles explicados por McMillan', url: 'https://www.mcmillanrunning.com/selecting-the-right-mcmillan-training-plan/' },
    };
  }
  if (methodId === 'mcmillan' && options.paceBasis === 'goal') return {
    weeklyKm: GENERAL_REFERENCE[index], attribution: 'adapted', label: 'Referencia provisional · falta tu marca actual',
    explanation: `${level.name}: los rodajes publicados duran ${level.regularMinutes.join('–')} min y el largo ${level.longMinutes.join('–')} min. Añade una marca real para convertir esas duraciones a kilómetros. Mientras tanto se usa la referencia general de la app, independiente de tu meta. Comprueba el volumen que ya toleras.`,
    source: { title: 'Niveles de McMillan', url: 'https://www.mcmillanrunning.com/selecting-the-right-mcmillan-training-plan/' },
  };
  if (methodId === 'hansons' && index >= 2) {
    const half = index === 2;
    const miles = half ? 33 : 38;
    return {
      weeklyKm: Number((miles * 1.609344).toFixed(1)), attribution: 'published', label: 'Volumen publicado · Advanced',
      explanation: `El PDF Advanced de Hansons indica ${miles} millas (${(miles * 1.609344).toFixed(1)} km) en la semana ${half ? '2, primera con calidad' : '1'}. Usamos ese volumen como base; el calendario y la progresión siguen adaptados.`,
      source: { title: 'PDF Advanced de Hansons', url: `https://s3.us-central-1.wasabisys.com/hansons/Advanced_${half ? 'Half_Marathon_-_3.15' : 'Marathon_-_new'}.pdf` },
    };
  }
  if (methodId === 'higdon' && distanceKm === 10) return {
    weeklyKm: 32.2, attribution: 'published', label: 'Base publicada · punto medio del rango',
    explanation: 'Higdon dirige su 10K Intermediate a quien ya corre 15–25 millas por semana. Seleccionamos 20 millas (32.2 km), el centro de ese rango de entrada; no es una semana copiada del plan.',
    source: { title: 'Base del 10K Intermediate de Higdon', url: 'https://www.halhigdon.com/training-programs/10k-training/intermediate-10k/' },
  };
  if (methodId === 'pfitzinger' && index >= 2) {
    const half = index === 2;
    return {
      weeklyKm: level.weeklyRange[0], attribution: 'published', label: `Referencia publicada · ${level.name}`,
      explanation: `${level.description} Adaptamos la distribución a tus días; esto no reproduce la secuencia diaria del plan original.`,
      source: { title: 'Volumen publicado por Pfitzinger', url: `https://www.pfitzingercoaching.com/${half ? 'halfmarathonplans' : 'marathonplans'}` },
    };
  }
  return {
    weeklyKm: GENERAL_REFERENCE[index], attribution: 'adapted', label: 'Referencia general de la app · no del autor',
    explanation: `No hemos verificado un volumen inicial único aplicable a ${method.name} para esta distancia. Se usa una base general por distancia, igual para cualquier método sin cifra publicada verificable. Puedes personalizarla; no es una recomendación de ${method.author}.`,
    source: method.sources[0],
  };
}

export function startingVolume(proposedKm, actualKm) {
  if (!Number.isFinite(proposedKm) || proposedKm < 8 || proposedKm > 250) throw new Error('El volumen propuesto debe estar entre 8 y 250 km.');
  if (actualKm === undefined) return { weeklyKm: proposedKm, limited: false };
  if (!Number.isFinite(actualKm) || actualKm < 8 || actualKm > 250) throw new Error('Introduce entre 8 y 250 km realmente realizados por semana.');
  return { weeklyKm: Math.min(proposedKm, actualKm), limited: proposedKm > actualKm };
}
