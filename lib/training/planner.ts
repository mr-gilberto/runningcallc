import { getMethod } from './methods.ts';
import { calculatePaces, midPace } from './pacing.ts';
import { formatClock, formatKm } from './format.ts';
import type { MethodId, PaceKind, PaceRange, PlanInput, PlanResult, PlanWeek, Segment, SessionType, TrainingSession } from './types.ts';

const DAY_MS = 86400000;
const DISTANCES = [5, 10, 21.0975, 42.195];
const iso = (date: Date): string => date.toISOString().slice(0, 10);
const plusDays = (date: string, days: number): string => iso(new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS));
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
const validNumber = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function parsePlanInput(raw: unknown): PlanInput {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Introduce los datos del objetivo.');
  const value = raw as Record<string, unknown>;
  if (typeof value.distanceKm !== 'number' || !DISTANCES.includes(value.distanceKm)) throw new Error('Elige 5 km, 10 km, medio maratón o maratón. La distancia debe estar en kilómetros.');
  if (!validNumber(value.goalSeconds, 1, 86400)) throw new Error('Introduce un tiempo objetivo válido en segundos.');
  const method = getMethod(value.methodId as MethodId);
  if (!validNumber(value.daysPerWeek, method.minDays, method.maxDays) || !Number.isInteger(value.daysPerWeek)) throw new Error(`${method.name} usa entre ${method.minDays} y ${method.maxDays} días de carrera en esta versión.`);
  if (!validNumber(value.weeklyKm, 8, 250)) throw new Error('Introduce entre 8 y 250 km semanales como volumen de referencia.');
  if (typeof value.startDate !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value.startDate) || !Number.isFinite(Date.parse(`${value.startDate}T12:00:00Z`)) || iso(new Date(`${value.startDate}T12:00:00Z`)) !== value.startDate) throw new Error('Introduce una fecha de inicio válida.');
  if (value.blockOffset !== undefined && value.blockOffset !== 0 && value.blockOffset !== 1) throw new Error('Elige el bloque actual o el siguiente.');
  const input: PlanInput = { distanceKm: value.distanceKm, goalSeconds: value.goalSeconds, methodId: method.id, startDate: value.startDate, weeklyKm: value.weeklyKm, daysPerWeek: value.daysPerWeek, blockOffset: (value.blockOffset as number) ?? 0 };
  if (value.fitness !== undefined && value.fitness !== null) {
    const fitness = value.fitness as Record<string, unknown>;
    if (typeof fitness !== 'object' || Array.isArray(fitness) || typeof fitness.distanceKm !== 'number' || !DISTANCES.includes(fitness.distanceKm) || !validNumber(fitness.seconds, 1, 86400)) throw new Error('Introduce una distancia y un tiempo válidos para tu marca reciente.');
    input.fitness = { distanceKm: fitness.distanceKm, seconds: fitness.seconds };
  }
  return input;
}

function weekPattern(input: PlanInput, number: number): SessionType[] {
  const pattern: SessionType[] = Array(7).fill('rest');
  const runDays: Record<MethodId, number[]> = {
    daniels: [1, 3, 6, 5, 2, 0, 4], higdon: [1, 2, 4, 6, 5, 0],
    hansons: [0, 1, 3, 4, 5, 6], pfitzinger: [1, 3, 5, 6, 2, 0, 4],
    '8020': [1, 3, 6, 5, 2, 0, 4], first: [1, 3, 6]
  };
  for (const day of runDays[input.methodId].slice(0, input.daysPerWeek)) pattern[day] = 'easy';
  pattern[6] = 'long';
  if (input.methodId === 'first') {
    pattern[1] = 'intervals'; pattern[3] = 'tempo'; pattern[0] = 'cross'; pattern[4] = 'cross';
  } else if (input.methodId === 'hansons') {
    pattern[1] = 'intervals'; pattern[3] = 'tempo';
  } else if (input.methodId === 'pfitzinger') {
    pattern[1] = number % 2 === 0 ? 'tempo' : 'intervals'; pattern[3] = 'medium';
  } else if (input.methodId === 'higdon') {
    pattern[2] = number % 2 === 0 ? 'intervals' : 'tempo';
  } else {
    pattern[1] = number % 2 === 0 ? 'intervals' : 'tempo';
    if (input.daysPerWeek >= 5) pattern[3] = pattern[1] === 'tempo' ? 'intervals' : 'tempo';
    else pattern[3] = 'medium';
  }
  return pattern;
}

function segment(kind: Segment['kind'], label: string, km: number, pace: PaceRange): Segment {
  return { kind, label, distanceKm: km, durationSeconds: km * midPace(pace), pace };
}

function makeSession(date: string, type: SessionType, title: string, instruction: string, segments: Segment[], paceRange?: PaceRange, repetitions?: TrainingSession['repetitions']): TrainingSession {
  const timed = segments.filter(segment => segment.pace);
  const untimed = sum(segments.filter(segment => !segment.pace).map(segment => segment.durationSeconds));
  return {
    id: `${date}-${type}`, date, type, title, instruction, segments, paceRange, repetitions,
    distanceKm: sum(segments.map(segment => segment.distanceKm)),
    durationSeconds: sum(segments.map(segment => segment.durationSeconds)),
    durationRange: { min: untimed + sum(timed.map(segment => segment.distanceKm * segment.pace!.fast)), max: untimed + sum(timed.map(segment => segment.distanceKm * segment.pace!.slow)) },
    hardSeconds: sum(segments.filter(segment => segment.kind === 'run' && (type === 'intervals' || type === 'tempo')).map(segment => segment.durationSeconds))
  };
}

function continuous(date: string, type: SessionType, km: number, paces: PlanResult['paces'], input: PlanInput): TrainingSession {
  if (type === 'rest') return makeSession(date, type, 'Descansa', 'Hoy no hay carrera programada.', []);
  if (type === 'cross') return makeSession(date, type, 'Bici o natación suave', 'Mantén un esfuerzo cómodo durante 40 minutos.', [{ kind: 'cross', label: 'Bici o natación suave', distanceKm: 0, durationSeconds: 2400 }]);
  const kind: PaceKind = type === 'long' ? 'long' : type === 'medium' ? 'medium' : 'easy';
  const pace = paces[kind];
  const durationLimit = type === 'long' ? input.methodId === 'daniels' ? 9000 : 10800 : type === 'medium' ? 7200 : 5400;
  const distanceLimit = type === 'long' ? input.distanceKm <= 5 ? 16 : input.distanceKm <= 10 ? 22 : input.distanceKm < 30 ? 28 : 35 : type === 'medium' ? 24 : 20;
  // Product guardrails bound the entire pace range, not just its midpoint.
  const distance = Math.min(km, durationLimit / pace.slow, distanceLimit);
  const label = type === 'long' ? 'Tirada larga' : type === 'medium' ? 'Rodaje medio' : 'Rodaje suave';
  return makeSession(date, type, label, `Corre ${formatKm(distance)} km de forma continua y a esfuerzo cómodo.`, [segment('run', 'Carrera continua', distance, pace)], pace);
}

function quality(date: string, type: 'intervals' | 'tempo', km: number, weeklyKm: number, number: number, input: PlanInput, paces: PlanResult['paces'], hardScale = 1): TrainingSession {
  km = Math.min(km, 5400 / paces.easy.slow);
  const shortReps = type === 'intervals' && input.methodId === 'daniels' && number % 4 === 0;
  const strength = type === 'intervals' && input.methodId === 'hansons' && number >= 4 && input.distanceKm === 21.0975;
  let workPace = paces[type === 'tempo' ? 'threshold' : shortReps ? 'repetition' : 'interval'];
  if (strength) workPace = { fast: paces.race.fast - 10 / 1.609344, slow: paces.race.slow - 10 / 1.609344 };
  const workMid = midPace(workPace);
  const maxWorkFraction = input.methodId === 'first' ? (type === 'tempo' ? .25 : .20) : input.methodId === 'hansons' ? (type === 'tempo' ? .18 : .12) : shortReps ? .05 : type === 'tempo' ? .10 : .08;
  const absoluteLimit = input.methodId === 'daniels' && type === 'intervals' ? shortReps ? 5 * 1.609344 : 10 : Number.POSITIVE_INFINITY;
  const workTimeLimit = type === 'tempo' ? input.methodId === 'hansons' ? 3600 : 2400 : 2400;
  const workBudget = Math.min(weeklyKm * maxWorkFraction, absoluteLimit, workTimeLimit / workPace.slow) * hardScale;
  const easyMid = midPace(paces.easy);
  const minimumEasy = 2;
  if (km < 3.2 || workBudget < .4) return continuous(date, 'easy', km, paces, input);

  if (type === 'tempo') {
    const workKm = Math.min(Math.max(.5, km - minimumEasy), workBudget);
    if (workKm < .5) return continuous(date, 'easy', km, paces, input);
    const easyKm = Math.min(km - workKm, 2400 / paces.easy.slow);
    const warmup = easyKm / 2;
    const cooldown = easyKm / 2;
    const atRace = input.methodId === 'hansons';
    const title = atRace ? 'Practica tu ritmo de carrera' : 'Carrera sostenida exigente';
    const instruction = `Tras calentar, corre ${formatKm(workKm)} km sin pausas a un esfuerzo controlado. Luego baja el ritmo para terminar.`;
    return makeSession(date, type, title, instruction, [segment('warmup', 'Calienta suave', warmup, paces.easy), segment('run', atRace ? 'Mantén tu ritmo de carrera' : 'Corre a ritmo sostenido', workKm, workPace), segment('cooldown', 'Termina suave', cooldown, paces.easy)], workPace);
  }

  // Intervals are timed per repetition; all pace calculations remain seconds/km.
  let repKm = shortReps ? .4 : 1;
  while (repKm * workMid > (shortReps ? 120 : 300) && repKm > .2) repKm = Math.round((repKm - .2) * 10) / 10;
  if (repKm * workMid < 60 && !shortReps) repKm = Math.min(1.2, repKm + .2);
  const recoverySeconds = input.methodId === 'first' ? 90 : shortReps ? Math.ceil(workMid * repKm * 2 / 30) * 30 : Math.min(180, Math.max(60, Math.round(workMid * repKm * .65 / 15) * 15));
  let count = Math.min(10, Math.floor(workBudget / repKm));
  while (count >= 2 && count * repKm + (count - 1) * recoverySeconds / easyMid + minimumEasy > km) count--;
  if (count < 2) return continuous(date, 'easy', km, paces, input);
  const recoveryKm = (count - 1) * recoverySeconds / easyMid;
  const easyKm = Math.min(Math.max(minimumEasy, km - count * repKm - recoveryKm), 2400 / paces.easy.slow);
  const warmup = easyKm / 2;
  const cooldown = easyKm / 2;
  const parts: Segment[] = [segment('warmup', 'Calienta suave', warmup, paces.easy)];
  for (let index = 0; index < count; index++) {
    parts.push(segment('run', `Tramo ${index + 1} de ${count}`, repKm, workPace));
    if (index < count - 1) parts.push({ kind: 'recover', label: 'Recupera trotando', distanceKm: recoverySeconds / easyMid, durationSeconds: recoverySeconds, pace: { fast: easyMid, slow: easyMid } });
  }
  parts.push(segment('cooldown', 'Termina suave', cooldown, paces.easy));
  const distanceLabel = repKm < 1 ? `${Math.round(repKm * 1000)} m` : `${formatKm(repKm)} km`;
  return makeSession(date, type, `Corre ${count} veces ${distanceLabel}`, `Haz cada tramo en ${formatClock(workPace.fast * repKm)}${Math.round(workPace.fast) !== Math.round(workPace.slow) ? `–${formatClock(workPace.slow * repKm)}` : ''}. Trota ${formatClock(recoverySeconds)} entre tramos.`, parts, workPace, { count, distanceMeters: repKm * 1000, workSeconds: { fast: workPace.fast * repKm, slow: workPace.slow * repKm }, recoverySeconds });
}

function generateWeek(input: PlanInput, paces: PlanResult['paces'], index: number): PlanWeek {
  const number = index + (input.blockOffset ?? 0) * 4;
  const factor = [1, 1.04, 1.08, .85][index] * ((input.blockOffset ?? 0) ? 1.08 : 1);
  const weeklyKm = input.weeklyKm * factor;
  const pattern = weekPattern(input, number);
  const weights: Record<SessionType, number> = { rest: 0, cross: 0, easy: 1, medium: 1.5, long: 2.2, intervals: 1.1, tempo: 1.1 };
  const weightSum = sum(pattern.map(type => weights[type]));
  const distances = pattern.map(type => weights[type] / weightSum * weeklyKm);
  const longIndex = pattern.indexOf('long');
  const longFraction = input.methodId === 'first' ? .43 : input.methodId === 'hansons' ? .28 : input.methodId === 'higdon' ? .35 : input.daysPerWeek === 3 ? .40 : .30;
  const excess = Math.max(0, distances[longIndex] - weeklyKm * longFraction);
  distances[longIndex] -= excess;
  const otherWeight = sum(pattern.map((type, day) => day === longIndex ? 0 : weights[type]));
  distances.forEach((distance, day) => { if (day !== longIndex) distances[day] = distance + excess * weights[pattern[day]] / otherWeight; });
  const startDate = plusDays(input.startDate, number * 7);
  let effectiveWeeklyKm = weeklyKm;
  let hardScale = 1;
  let days: TrainingSession[] = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    days = Array.from({ length: 7 }, (_, dayOffset) => {
      const date = plusDays(startDate, dayOffset);
      const day = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
      const type = pattern[day];
      const km = input.methodId === 'daniels' && type === 'long' ? Math.min(distances[day], effectiveWeeklyKm * .3) : distances[day];
      return type === 'intervals' || type === 'tempo' ? quality(date, type, km, effectiveWeeklyKm, number, input, paces, hardScale) : continuous(date, type, km, paces, input);
    });
    const hardSeconds = sum(days.map(day => day.hardSeconds));
    const totalSeconds = sum(days.map(day => day.durationSeconds));
    const actualKm = sum(days.map(day => day.distanceKm));
    if (input.methodId === 'daniels' && effectiveWeeklyKm > actualKm + .000001) { effectiveWeeklyKm = actualKm; continue; }
    if (input.methodId !== '8020' || hardSeconds <= totalSeconds * .2 + .001) break;
    hardScale *= .9;
  }
  const totalSeconds = sum(days.map(day => day.durationSeconds));
  return { number: number + 1, startDate, endDate: plusDays(startDate, 6), days, totalKm: sum(days.map(day => day.distanceKm)), totalSeconds, qualityPercent: totalSeconds ? 100 * sum(days.map(day => day.hardSeconds)) / totalSeconds : 0 };
}

export function createPlan(raw: PlanInput): PlanResult {
  const input = parsePlanInput(raw);
  const method = getMethod(input.methodId);
  const { paces, vdot } = calculatePaces(input);
  const weeks = Array.from({ length: 4 }, (_, index) => generateWeek(input, paces, index));
  const alerts: string[] = [];
  const requestedKm = input.weeklyKm * (input.blockOffset ? 1.08 : 1);
  if (weeks[0].totalKm < requestedKm * .8) throw new Error('Ese volumen no cabe en esta distribución sin sesiones demasiado largas. Reduce los kilómetros o elige más días de carrera.');
  if (weeks[0].totalKm < requestedKm - .5) alerts.push(`Este bloque programa ${formatKm(weeks[0].totalKm)} km en la primera semana para respetar los límites de duración de las sesiones.`);
  if (!input.fitness) alerts.push('Estos ritmos proyectan tu objetivo. Una marca reciente permite ajustarlos a tu condición actual.');
  if ((input.methodId === 'hansons' || input.methodId === 'higdon') && input.distanceKm < 20) alerts.push('Para esta distancia se adaptan los principios del método; no se reproduce un plan oficial.');
  if (input.weeklyKm < 20) alerts.push('Con este volumen, algunas sesiones de calidad se convierten en rodajes suaves.');
  const distance = input.distanceKm < 15 ? 8 : 12;
  const examples: PlanResult['examples'] = [
    { label: 'Rodaje suave', pace: paces.easy, example: '5 km continuos', time: { fast: paces.easy.fast * 5, slow: paces.easy.slow * 5 }, unit: 'en total' },
    { label: 'Rodaje medio', pace: paces.medium, example: '8 km continuos', time: { fast: paces.medium.fast * 8, slow: paces.medium.slow * 8 }, unit: 'en total' },
    { label: 'Tirada larga', pace: paces.long, example: `${distance} km continuos`, time: { fast: paces.long.fast * distance, slow: paces.long.slow * distance }, unit: 'en total' },
    { label: 'Carrera sostenida', pace: paces.threshold, example: '1 km de trabajo', time: { ...paces.threshold }, unit: 'por tramo' },
    { label: 'Series largas', pace: paces.interval, example: '1,000 m de trabajo', time: { ...paces.interval }, unit: 'por tramo' },
    { label: 'Tramos rápidos cortos', pace: paces.repetition, example: '400 m de trabajo', time: { fast: paces.repetition.fast * .4, slow: paces.repetition.slow * .4 }, unit: 'por tramo' }
  ];
  return { method, paceBasis: input.fitness ? 'recent' : 'goal', target: { distanceKm: input.distanceKm, seconds: input.goalSeconds, pace: input.goalSeconds / input.distanceKm }, vdot, paces, weeks, examples, totalKm: sum(weeks.map(week => week.totalKm)), totalSeconds: sum(weeks.map(week => week.totalSeconds)), alerts };
}
