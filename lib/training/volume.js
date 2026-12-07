import { getMethod } from './methods.js';

// Neutral app fallback only where no single applicable author mileage was verified.
// Never invent different kilometre targets merely to distinguish coach names.
const GENERAL_REFERENCE = [35, 42, 48, 60];

export function getVolumeReference(methodId, distanceKm) {
  const method = getMethod(methodId);
  if (![5, 10, 21.0975, 42.195].includes(distanceKm)) throw new Error('Elige una distancia de carrera válida.');
  const index = distanceKm === 5 ? 0 : distanceKm === 10 ? 1 : distanceKm < 30 ? 2 : 3;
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
      weeklyKm: 48, attribution: 'published', label: 'Referencia publicada · nivel 2',
      explanation: `Pfitzinger publica ${half ? '48–55' : '48–56'} km en la primera semana del nivel 2. Usamos el extremo inicial y adaptamos su calendario a los días elegidos.`,
      source: { title: 'Volumen publicado por Pfitzinger', url: `https://www.pfitzingercoaching.com/${half ? 'halfmarathonplans' : 'marathonplans'}` },
    };
  }
  return {
    weeklyKm: GENERAL_REFERENCE[index], attribution: 'adapted', label: 'Referencia general de la app · no del autor',
    explanation: `No hemos verificado un volumen inicial único aplicable a ${method.name} para esta distancia. Se usa una base general por distancia, igual para cualquier método sin cifra publicada verificable. Puedes personalizarla; no es una recomendación de ${method.author}.`,
    source: method.sources[0],
  };
}
