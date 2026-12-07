// One intensity definition for the plan and repetition tables. Limits are not universal.
export function workProfile(paces, methodId, { distanceKm = 10, week = 1, short = false, activation = false, tempo = false, specific = false } = {}) {
  let kind = tempo ? 'threshold' : short && ['ritmo', 'daniels', 'mcmillan'].includes(methodId) ? 'repetition' : 'interval';
  let pace = paces[kind];
  let limitSeconds = tempo ? null : kind === 'repetition' ? 120 : 300;
  let label = tempo ? 'Resistencia sostenida · umbral' : kind === 'repetition' ? 'Rapidez y técnica' : 'Potencia aeróbica';
  let purpose = tempo ? 'Acumular trabajo exigente y estable para mejorar la resistencia.' : kind === 'repetition' ? 'Mejorar coordinación y economía con tramos cortos y recuperación amplia.' : 'Acumular minutos de trabajo aeróbico intenso.';
  let feel = tempo ? 'Exigente y estable; termina cada tramo con control.' : kind === 'repetition' ? 'Rápido y relajado, manteniendo la técnica; recupera antes del siguiente tramo.' : 'Exigente, sin salir al máximo ni acelerar cada repetición.';
  let recovery = tempo ? 'Trote breve entre tramos; el tempo continuo no tiene pausas dentro del bloque.' : kind === 'repetition' ? 'Recuperación amplia para volver a correr coordinado.' : 'Trota suave el tiempo indicado; el descanso forma parte de la sesión.';
  let source = 'https://vdoto2.com/learn-more/training-definitions';
  let intensity = tempo ? 'Esfuerzo de carrera de aproximadamente una hora, estimado; no es un umbral medido.' : kind === 'repetition' ? 'Esfuerzo aproximado de 1.500 m o milla, estimado; rapidez con técnica, sin esprint máximo.' : 'Intensidad aeróbica intensa estimada con el modelo VDOT; no equivale a una vVO₂máx medida.';
  if (!tempo && ['first', 'higdon', 'pfitzinger', 'hansons'].includes(methodId)) {
    intensity = methodId === 'hansons' || methodId === 'higdon' && distanceKm === 21.0975 ? 'Ritmo equivalente estimado de una carrera de 5–10 km.' : 'Ritmo equivalente estimado de una carrera de 5 km.';
    label = 'Intervalos al esfuerzo de carrera';
    source = methodId === 'first' ? 'https://www.furman.edu/first/wp-content/uploads/sites/168/2020/01/Fast-Results.pdf' : methodId === 'higdon' ? 'https://www.halhigdon.com/training-programs/half-marathon-training/intermediate-2-half-marathon/' : methodId === 'pfitzinger' ? 'https://www.pfitzingercoaching.com/training-pace-table' : 'https://hansons-running.com/content/training-plans';
  }
  if (methodId === 'mcmillan') source = 'https://www.mcmillanrunning.com/training-plan-guide/';
  if (tempo && methodId === 'pfitzinger') intensity = 'Esfuerzo de carrera de 45–60 minutos, estimado con el modelo común; no medimos lactato.';
  if (!tempo && methodId === 'tinman') {
    kind = 'cv'; pace = paces.interval; limitSeconds = null; label = 'Resistencia a velocidad crítica · CV';
    purpose = 'Repetir un esfuerzo estimado que podrías sostener 30–35 minutos en carrera.';
    feel = 'Exigente y controlado; no es un esprint.';
    recovery = 'Trote de 90, 75 o 60 segundos según la semana de esta adaptación.';
    source = 'https://cdn4.sportngin.com/attachments/document/0116/3775/CriticalVelocityPPT_.pdf';
    intensity = 'Esfuerzo equivalente de carrera de 30–35 minutos; CV estimada, no velocidad crítica medida.';
  }
  if (!tempo && methodId === 'hansons' && distanceKm >= 20 && week >= 11 && !activation) {
    kind = 'strength'; limitSeconds = null; label = 'Resistencia específica · fase final';
    pace = distanceKm >= 30 ? { fast: paces.race.fast - 10 / 1.609344, slow: paces.race.slow - 10 / 1.609344 } : { fast: paces.interval.slow, slow: paces.interval.slow };
    purpose = distanceKm >= 30 ? 'Sostener bloques ligeramente más rápidos que el ritmo de maratón estimado.' : 'Sostener bloques al ritmo estimado de 10K para preparar el medio.';
    feel = 'Sostenido y controlado; un tramo puede durar más de cinco minutos.';
    recovery = 'Recuperación trotando entre bloques; esta adaptación usa 400 m.';
    source = 'https://lukehumphreyrunning.com/marathon-strength-workouts/';
    intensity = distanceKm >= 30 ? 'Ritmo específico de maratón estimado menos 10 s/milla; no es intensidad de VO₂máx.' : 'Ritmo equivalente estimado de 10 km; resistencia específica para medio maratón.';
  }
  if (tempo && (methodId === 'hansons' || methodId === 'ritmo' && specific)) {
    kind = 'race'; pace = paces.race; label = 'Práctica del ritmo de competición';
    purpose = 'Acumular tiempo continuo al ritmo específico seleccionado para esta preparación.';
    feel = 'Estable y controlado; el tiempo objetivo futuro no acredita por sí solo este esfuerzo.';
    source = 'https://hansons-running.com/content/training-plans';
    intensity = 'Ritmo específico de competición: proyección estimada, sin acreditar tolerancia a la distancia.';
    if (methodId === 'ritmo' && distanceKm <= 10) {
      limitSeconds = 300;
      label = 'Intervalos específicos de competición';
      purpose = 'Practicar tramos al ritmo equivalente de tu distancia, con recuperación amplia y carga acotada.';
      recovery = 'Recuperación trotando de duración similar al trabajo; no son bloques de umbral con pausa breve.';
    }
  }
  if (methodId === 'ritmo') source = 'https://pubmed.ncbi.nlm.nih.gov/23539308/';
  return { kind, pace, limitSeconds, label, purpose, feel, recovery, source, intensity };
}
