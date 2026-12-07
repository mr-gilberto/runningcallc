// Author-specific profiles. Labels are not universal race-time classifications.
export function getVolumeLevels(methodId, distanceKm) {
  if (methodId === 'mcmillan') return [
    { id: 'm3', name: 'L3 · Intermedio', regularMinutes: [30, 45], longMinutes: [60, 75], description: 'Fuente: 4–6 días; rodajes de 30–45 min y largo de 60–75 min. Aquí calculamos con tus días elegidos.' },
    { id: 'm4', name: 'L4 · Intermedio / avanzado', regularMinutes: [50, 60], longMinutes: [90, 90], description: 'Fuente: 4–7 días; rodajes de 50–60 min y largo de al menos 90 min. No exige un tiempo de maratón.' },
    { id: 'm5', name: 'L5 · Avanzado de alto volumen', regularMinutes: [60, 80], longMinutes: [120, 120], description: 'Fuente: 5–7 días; rodajes de 60–80 min y largo de al menos 120 min. Requiere experiencia con ese volumen.' },
  ];
  if (methodId === 'pfitzinger' && distanceKm >= 20) {
    const half = distanceKm < 30;
    return [
      { id: 'p2', name: 'Nivel 2 · Intermedio', weeklyRange: half ? [48, 55] : [48, 56], entryKm: 40 },
      { id: 'p3', name: 'Nivel 3 · Más volumen', weeklyRange: half ? [68, 77] : [74, 84], entryKm: 64 },
      { id: 'p4', name: 'Nivel 4 · Volumen alto', weeklyRange: half ? [89, 100] : [92, 104], entryKm: 89 },
    ].map(level => ({ ...level, description: `Fuente: ya corres ${level.entryKm}+ km/semana. Primera semana: ${level.weeklyRange[0]}–${level.weeklyRange[1]} km. El original usa ${level.id === 'p2' ? '4' : level.id === 'p3' ? '5–6' : '6–7'} días; aquí se adapta a tus 5/6. Se selecciona el extremo inferior.` }));
  }
  return [];
}

export function selectVolumeLevel(methodId, distanceKm, levelId) {
  const levels = getVolumeLevels(methodId, distanceKm);
  return levels.find(level => level.id === levelId) ?? levels[0] ?? null;
}
