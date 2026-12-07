// One intensity definition for the plan and repetition tables. Limits are not universal.
export function workProfile(paces, methodId, { distanceKm = 10, week = 1, short = false, activation = false, tempo = false } = {}) {
  let kind = tempo ? 'threshold' : short && ['daniels', 'mcmillan'].includes(methodId) ? 'repetition' : 'interval';
  let pace = paces[kind];
  let limitSeconds = tempo ? null : kind === 'repetition' ? 120 : 300;
  let label = tempo ? 'Resistencia sostenida · umbral' : kind === 'repetition' ? 'Rapidez y técnica' : 'Potencia aeróbica';
  let purpose = tempo ? 'Acumular trabajo exigente y estable para mejorar la resistencia.' : kind === 'repetition' ? 'Mejorar coordinación y economía con tramos cortos y recuperación amplia.' : 'Acumular minutos de trabajo aeróbico intenso.';
  let feel = tempo ? 'Exigente y estable; termina cada tramo con control.' : kind === 'repetition' ? 'Rápido y relajado, manteniendo la técnica; recupera antes del siguiente tramo.' : 'Exigente, sin salir al máximo ni acelerar cada repetición.';
  let recovery = tempo ? 'Trote breve entre tramos; el tempo continuo no tiene pausas dentro del bloque.' : kind === 'repetition' ? 'Recuperación amplia para volver a correr coordinado.' : 'Trota suave el tiempo indicado; el descanso forma parte de la sesión.';
  let source = 'https://vdoto2.com/learn-more/training-definitions';
  if (!tempo && methodId === 'tinman') {
    kind = 'cv'; pace = paces.interval; limitSeconds = null; label = 'Resistencia a velocidad crítica · CV';
    purpose = 'Repetir un esfuerzo estimado que podrías sostener 30–35 minutos en carrera.';
    feel = 'Exigente y controlado; no es un esprint.';
    recovery = 'Trote de 90, 75 o 60 segundos según la semana de esta adaptación.';
    source = 'https://cdn4.sportngin.com/attachments/document/0116/3775/CriticalVelocityPPT_.pdf';
  }
  if (!tempo && methodId === 'hansons' && distanceKm >= 20 && week >= 11 && !activation) {
    kind = 'strength'; limitSeconds = null; label = 'Resistencia específica · fase final';
    pace = distanceKm >= 30 ? { fast: paces.race.fast - 10 / 1.609344, slow: paces.race.slow - 10 / 1.609344 } : { fast: paces.interval.slow, slow: paces.interval.slow };
    purpose = distanceKm >= 30 ? 'Sostener bloques ligeramente más rápidos que el ritmo de maratón estimado.' : 'Sostener bloques al ritmo estimado de 10K para preparar el medio.';
    feel = 'Sostenido y controlado; un tramo puede durar más de cinco minutos.';
    recovery = 'Recuperación trotando entre bloques; esta adaptación usa 400 m.';
    source = 'https://lukehumphreyrunning.com/marathon-strength-workouts/';
  }
  if (tempo && methodId === 'hansons') {
    kind = 'race'; pace = paces.race; label = 'Práctica del ritmo de competición';
    purpose = 'Acumular tiempo continuo al ritmo específico seleccionado para esta preparación.';
    feel = 'Estable y controlado; el tiempo objetivo futuro no acredita por sí solo este esfuerzo.';
    source = 'https://hansons-running.com/content/training-plans';
  }
  return { kind, pace, limitSeconds, label, purpose, feel, recovery, source };
}
