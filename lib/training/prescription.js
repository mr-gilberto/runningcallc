// Pure prescription policy and post-construction audit; seconds, kilometres, seconds/km.
import { referencePace } from './pacing.js';

const DANIELS = 'https://vdoto2.com/learn-more/training-definitions';
const PUZZLE = 'https://pubmed.ncbi.nlm.nih.gov/23539308/';
const MILE_KM = 1.609344;

export function qualityPolicy(profile, methodId, { distanceKm = 10, activation = false } = {}) {
  const speed = profile.kind === 'repetition';
  const specificMarathon = profile.kind === 'race' && distanceKm >= 30;
  const specificIntervals = methodId === 'ritmo' && profile.kind === 'race' && distanceKm <= 10;
  const interval = profile.kind === 'interval' || profile.kind === 'cv' || specificIntervals;
  const sustained = ['threshold', 'race'].includes(profile.kind);
  const continuous = sustained && (['first', 'hansons'].includes(methodId) || methodId === 'higdon' && activation || methodId === 'ritmo' && profile.kind === 'race' && distanceKm >= 20);
  const fraction = speed ? .05 : specificMarathon ? .20 : interval ? .08 : .10;
  const absoluteKm = speed ? 5 * MILE_KM : specificMarathon ? 18 * MILE_KM : interval ? 10 : Infinity;
  const rule = speed ? 'Menor de 5% semanal y 5 millas.' : specificMarathon ? 'Menor de 20% semanal y 18 millas.' : interval ? 'Menor de 8% semanal y 10 km.' : 'Hasta 10% semanal de trabajo sostenido.';
  const borrowed = methodId !== 'daniels';
  return {
    fraction, absoluteKm, specificIntervals, continuous, timeLimitSeconds: profile.kind === 'race' && !specificIntervals ? 3600 : 2400,
    repetitionLimitSeconds: profile.limitSeconds,
    minimumRepetitionSeconds: (profile.kind === 'interval' || specificIntervals) && !activation ? 60 : null,
    activation,
    loadRule: `${rule} ${borrowed ? 'Guardia conservadora de Ritmo tomada de Daniels; no es un porcentaje oficial de este método.' : 'Referencia de Daniels; la cantidad concreta se ajusta a tu base y al espacio de la sesión.'} Además, techo operativo de ${profile.kind === 'race' && !specificIntervals ? 60 : 40} min de trabajo de Ritmo, no un óptimo individual publicado.`,
    loadSource: DANIELS,
    // Choosing one end of a published range is an explicit app choice, not an optimum.
    recoveryRule: continuous ? 'Bloque continuo: no hay pausas dentro del trabajo.'
      : profile.kind === 'strength' ? '400 m de trote entre bloques, adaptación métrica de Hansons.'
      : methodId === 'mcmillan' && !sustained ? speed ? 'Tres veces el trabajo; elección dentro de las 2–5 veces descritas por McMillan.' : 'Trote de igual duración que el trabajo, según la guía de McMillan.'
      : profile.kind === 'cv' ? 'Ciclo 90/75/60 s de la presentación de Schwartz; combinación con estas distancias adaptada.'
      : specificIntervals ? 'Trote de igual duración que el trabajo para estos intervalos específicos cortos; guardia prestada de Daniels, no recuperación breve de umbral.'
      : ['threshold', 'race'].includes(profile.kind) ? 'Sin pausas en el tempo continuo; 60 s en bloques de umbral como elección de Ritmo.'
      : speed ? 'Dos veces el trabajo como punto inicial de Ritmo; ampliar hasta recuperar técnica y soltura.'
      : 'Trote de igual duración que el trabajo: extremo de la recomendación de Daniels.',
    recoverySource: continuous || !sustained && ['mcmillan', 'tinman', 'hansons'].includes(methodId) ? profile.source : DANIELS,
    evidenceSource: PUZZLE
  };
}

export function recoveryFor(profile, policy, methodId, workSeconds, weekIndex, recoveryPace) {
  if (profile.kind === 'strength') return .4 * recoveryPace;
  if (profile.kind === 'cv') return 90 - 15 * (weekIndex % 3);
  if (['threshold', 'race'].includes(profile.kind) && !policy.specificIntervals) return 60;
  const multiple = profile.kind === 'repetition' ? methodId === 'mcmillan' ? 3 : 2 : 1;
  return Math.ceil(workSeconds * multiple / 15) * 15;
}

export function describePrescription(session, { policy, weeklyKm, workBudgetKm, paceBasis, phase = 'build', stage = 'development' }) {
  const work = session.segments.filter(segment => segment.kind === 'run');
  const recoveries = session.segments.filter(segment => segment.kind === 'recover');
  const total = (segments, key) => segments.reduce((sum, segment) => sum + segment[key], 0);
  const workKm = total(work, 'distanceKm');
  const workSeconds = total(work, 'durationSeconds');
  const recoverySeconds = total(recoveries, 'durationSeconds');
  const rep = session.repetitions;
  const profile = session.workout;
  const violations = [];
  if (!profile) throw new Error('Falta la intensidad de la sesión de calidad.');
  if (!work.length) violations.push('Falta trabajo efectivo.');
  if (workKm > workBudgetKm + 1e-6) violations.push('El trabajo excede el presupuesto de la sesión.');
  if (workKm > Math.min(weeklyKm * policy.fraction, policy.absoluteKm) + 1e-6) violations.push('El trabajo excede el límite semanal de esta intensidad.');
  if (workKm * profile.pace.slow > policy.timeLimitSeconds + 1e-6) violations.push('El trabajo supera el techo de duración de la sesión.');
  if (rep && (rep.count !== work.length || recoveries.length !== rep.count - 1)) violations.push('Repeticiones y pausas no coinciden con los segmentos.');
  if (rep && (!Number.isInteger(rep.count) || rep.count < 2 || work.some(segment => Math.abs(segment.distanceKm * 1000 - rep.distanceMeters) > 1e-6 || Math.abs(segment.durationSeconds - rep.referenceWorkSeconds) > 1e-6))) violations.push('Los tramos no coinciden con la repetición prescrita.');
  if (rep && recoveries.some(segment => Math.abs(segment.durationSeconds - rep.recoverySeconds) > 1e-6)) violations.push('Las pausas no coinciden con la recuperación prescrita.');
  if (Math.abs(total(session.segments, 'distanceKm') - session.distanceKm) > 1e-6 || Math.abs(total(session.segments, 'durationSeconds') - session.durationSeconds) > 1e-6) violations.push('El total no coincide con la suma de los segmentos.');
  if (!rep && recoveries.length) violations.push('Un bloque continuo contiene pausas inesperadas.');
  if (rep && policy.repetitionLimitSeconds !== null && rep.workSeconds.slow > policy.repetitionLimitSeconds + 1e-6) violations.push('Un tramo supera la duración de esta intensidad.');
  if (rep && policy.minimumRepetitionSeconds !== null && rep.workSeconds.fast < policy.minimumRepetitionSeconds - 1e-6) violations.push('Tramo demasiado breve para el formato de desarrollo elegido.');
  if (recoveries.some(segment => !segment.pace || segment.referencePace < referencePace(profile.pace))) violations.push('La recuperación no es más suave que el trabajo.');
  for (const [kind, seconds] of [['warmup', 600], ['cooldown', 300]]) {
    if (total(session.segments.filter(segment => segment.kind === kind), 'durationSeconds') < seconds - 1e-6) violations.push(`Falta tiempo mínimo de ${kind}.`);
  }
  const category = policy.activation ? 'activation' : profile.kind === 'repetition' ? 'speed'
    : profile.kind === 'interval' ? rep && rep.distanceMeters <= 600 ? 'short-interval' : 'long-interval'
    : profile.kind === 'cv' ? 'critical-velocity' : profile.kind === 'threshold' ? 'threshold' : 'race-specific';
  return {
    category, phase, stage, paceBasis, intensity: profile.intensity,
    workKm, workSeconds, repetitionCount: rep?.count ?? 1,
    repetitionSeconds: rep?.referenceWorkSeconds ?? workSeconds,
    recoveryCount: recoveries.length, recoverySeconds, recoveryKm: total(recoveries, 'distanceKm'),
    recoveryPace: recoveries[0]?.referencePace ?? null,
    workRecoveryRatio: rep ? rep.referenceWorkSeconds / rep.recoverySeconds : null,
    weeklyWorkFraction: workKm / weeklyKm, workBudgetKm,
    loadRule: policy.loadRule, loadSource: policy.loadSource,
    recoveryRule: policy.recoveryRule, recoverySource: policy.recoverySource,
    paceChangeRule: 'Mantén el ritmo mientras no cambien tu marca o el estímulo. Completar tramos o avanzar de semana no acredita correr más rápido.',
    violations
  };
}
