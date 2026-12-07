import { getMethod } from './methods.js';

// Original intermediate profiles for our adapted calendar, not universal author prescriptions.
const PROFILES = {
  daniels: [35, 42, 48, 70], higdon: [35, 40, 45, 56], hansons: [40, 48, 56, 64],
  pfitzinger: [40, 48, 48, 48], mcmillan: [35, 42, 50, 64], tinman: [38, 44, 52, 60], first: [35, 40, 46, 60],
};

export function getVolumeReference(methodId, distanceKm) {
  const method = getMethod(methodId);
  if (![5, 10, 21.0975, 42.195].includes(distanceKm)) throw new Error('Elige una distancia de carrera válida.');
  const index = distanceKm === 5 ? 0 : distanceKm === 10 ? 1 : distanceKm < 30 ? 2 : 3;
  if (methodId === 'pfitzinger' && index >= 2) {
    const half = index === 2;
    return {
      weeklyKm: 48, attribution: 'published', label: 'Referencia publicada · nivel 2',
      explanation: `Pfitzinger publica ${half ? '48–55' : '48–56'} km en la primera semana del nivel 2. Usamos el extremo inicial y adaptamos su calendario a los días elegidos.`,
      source: { title: 'Volumen publicado por Pfitzinger', url: `https://www.pfitzingercoaching.com/${half ? 'halfmarathonplans' : 'marathonplans'}` },
    };
  }
  return {
    weeklyKm: PROFILES[methodId][index], attribution: 'adapted', label: 'Perfil intermedio adaptado',
    explanation: `El método ${method.name} no fija aquí un kilometraje único para todos. Esta app propone un perfil intermedio para tu distancia, adaptado a su enfoque; no es una cifra oficial del autor.`,
    source: method.sources[0],
  };
}
