// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import { referencePace } from './pacing.js';
import { createCalculator, parseCalculatorInput } from './calculator.js';
import { formatClock, formatKm } from './format.js';
import { workProfile } from './work-profile.js';
import { qualityPolicy, recoveryFor, describePrescription } from './prescription.js';
const DAY_MS = 86400000;
const iso = (date) => date.toISOString().slice(0, 10);
const plusDays = (date, days) => iso(new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS));
const sum = (values) => values.reduce((total, value) => total + value, 0);
const validNumber = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const usesShortReps = (methodId, number, activation, stage) => methodId === 'ritmo' && (activation || stage === 'base') || methodId === 'daniels' && (activation || number % 4 === 0) || methodId === 'mcmillan' && (activation || number % 2 === 0);
export function parsePlanInput(raw) {
    const goal = parseCalculatorInput(raw);
    const value = raw;
    if (value.daysPerWeek !== 5 && value.daysPerWeek !== 6)
        throw new Error('Elige cinco o seis días de carrera por semana.');
    if (!validNumber(value.weeklyKm, 8, 250))
        throw new Error('Introduce entre 8 y 250 km semanales como volumen de referencia.');
    if (typeof value.startDate !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value.startDate) || !Number.isFinite(Date.parse(`${value.startDate}T12:00:00Z`)) || iso(new Date(`${value.startDate}T12:00:00Z`)) !== value.startDate)
        throw new Error('Introduce una fecha de inicio válida.');
    if (value.blockOffset !== undefined && value.blockOffset !== 0 && value.blockOffset !== 1)
        throw new Error('Elige el bloque actual o el siguiente.');
    return { ...goal, startDate: value.startDate, requestedWeeklyKm: value.weeklyKm, weeklyKm: goal.currentWeeklyKm === undefined ? value.weeklyKm : Math.min(value.weeklyKm, goal.currentWeeklyKm), daysPerWeek: value.daysPerWeek, blockOffset: value.blockOffset ?? 0 };
}
function weekPattern(daysPerWeek) {
    // The athlete's calendar takes precedence over the original author schedule.
    // Monday/Thursday quality, Tuesday/Friday medium, Saturday long.
    return ['intervals', 'medium', daysPerWeek === 6 ? 'easy' : 'rest', 'tempo', 'medium', 'long', 'rest'];
}
function segment(kind, label, km, pace) {
    const reference = referencePace(pace);
    return { kind, label, distanceKm: km, durationSeconds: km * reference, pace, referencePace: reference };
}
function makeSession(date, type, title, instruction, segments, paceRange, repetitions, workout) {
    const timed = segments.filter(segment => segment.pace);
    const untimed = sum(segments.filter(segment => !segment.pace).map(segment => segment.durationSeconds));
    return {
        id: `${date}-${type}`, date, type, title, instruction, segments, paceRange, referencePace: paceRange ? referencePace(paceRange) : undefined, repetitions, workout,
        distanceKm: sum(segments.map(segment => segment.distanceKm)),
        durationSeconds: sum(segments.map(segment => segment.durationSeconds)),
        durationRange: { min: untimed + sum(timed.map(segment => segment.distanceKm * segment.pace.fast)), max: untimed + sum(timed.map(segment => segment.distanceKm * segment.pace.slow)) },
        hardSeconds: sum(segments.filter(segment => segment.kind === 'run' && (type === 'intervals' || type === 'tempo')).map(segment => segment.durationSeconds))
    };
}
function continuous(date, type, km, paces, input) {
    if (type === 'rest')
        return makeSession(date, type, 'Descansa', 'Hoy no hay carrera programada.', []);
    if (type === 'cross')
        return makeSession(date, type, 'Bici o natación suave', 'Mantén un esfuerzo cómodo durante 40 minutos.', [{ kind: 'cross', label: 'Bici o natación suave', distanceKm: 0, durationSeconds: 2400 }]);
    const kind = type === 'long' ? 'long' : type === 'medium' ? 'medium' : input.daysPerWeek === 6 ? 'recovery' : 'easy';
    const pace = paces[kind];
    const durationLimit = type === 'long' ? input.methodId === 'daniels' ? 9000 : 10800 : type === 'medium' ? 7200 : 5400;
    const distanceLimit = type === 'long' ? input.distanceKm <= 5 ? 16 : input.distanceKm <= 10 ? 22 : input.distanceKm < 30 ? 28 : 35 : type === 'medium' ? 24 : 20;
    // Product guardrails bound the entire pace range, not just its midpoint.
    const distance = Math.min(km, durationLimit / pace.slow, distanceLimit);
    const label = type === 'long' ? 'Tirada larga' : type === 'medium' ? 'Rodaje medio' : input.daysPerWeek === 6 ? 'Recuperación suave' : 'Rodaje suave';
    const session = makeSession(date, type, label, `Corre ${formatKm(distance)} km de forma continua y a esfuerzo cómodo.`, [segment('run', 'Carrera continua', distance, pace)], pace);
    session.endurance = {
        purpose: type === 'long' ? 'Acumular más tiempo continuo y resistencia a la fatiga; no es una prueba de tu marca objetivo.' : type === 'medium' ? 'Sostener volumen aeróbico entre los días de calidad, sin convertir cada rodaje en otra sesión exigente.' : 'Recuperar y mantener continuidad con carga cómoda.',
        feel: 'Debes poder hablar con comodidad. Ajusta el esfuerzo si la pendiente, el calor o la fatiga cambian la sensación.',
        paceRule: type === 'long' ? 'Puede compartir ritmo con el rodaje suave. El estímulo cambia por duración y carga acumulada.' : '«Medio» describe la extensión de este rodaje, no una obligación de acelerar.',
        loadRule: input.methodId === 'ritmo' ? type === 'long' ? 'Hasta 30% del kilometraje semanal y 150 minutos: guardia conservadora tomada de Daniels, no distancia óptima calculada por PubMed.' : 'Repartimos los kilómetros restantes después de la calidad y el largo entre los rodajes de apoyo. Es una decisión operativa de Ritmo; no una dosis óptima validada.' : 'Kilómetros repartidos por la plantilla adaptada de Ritmo, no por una secuencia diaria oficial del entrenador.',
        source: 'https://pubmed.ncbi.nlm.nih.gov/25010379/'
    };
    return session;
}
function quality(date, type, km, weeklyKm, number, input, paces, hardScale = 1, activation = false, phase = 'build', stage = 'development', minimalEasy = false) {
    km = Math.min(km, 5400 / paces.easy.slow);
    const shortReps = type === 'intervals' && usesShortReps(input.methodId, number, activation, stage);
    const lateHansons = !activation && type === 'intervals' && input.methodId === 'hansons' && number >= 10 && input.distanceKm >= 20;
    const profile = workProfile(paces, input.methodId, { distanceKm: input.distanceKm, week: number + 1, short: shortReps, activation, tempo: type === 'tempo', specific: stage === 'specific' });
    const policy = qualityPolicy(profile, input.methodId, { distanceKm: input.distanceKm, activation });
    const workPace = profile.pace;
    const workMid = referencePace(workPace);
    const workBudget = Math.min(weeklyKm * policy.fraction, policy.absoluteKm, policy.timeLimitSeconds / workPace.slow) * hardScale;
    const easyMid = referencePace(paces.easy);
    const recoveryMid = referencePace(paces.recovery);
    const finish = session => {
        session.prescription = describePrescription(session, { policy, weeklyKm, workBudgetKm: workBudget, paceBasis: input.fitness ? 'recent' : 'goal', phase, stage });
        if (session.prescription.violations.length) throw new Error(`No se puede prescribir esta sesión: ${session.prescription.violations.join(' ')}`);
        return session;
    };
    // Product minimum: at least 10 min warm-up and 5 min cooldown, included in totals.
    // A distance-only minimum could leave fast runners warming up for a few minutes.
    const minimumEasy = Math.max(2, 900 / easyMid);
    const easyParts = distance => {
        const warmup = Math.max(distance / 2, 600 / easyMid);
        return { warmup, cooldown: distance - warmup };
    };
    if (km < Math.max(activation ? 2.6 : 3.2, minimumEasy + .4) || workBudget < .4)
        return continuous(date, 'easy', km, paces, input);
    if (type === 'tempo' && policy.continuous) {
        // Both published approaches prescribe continuous tempo, not invented rest breaks.
        const workKm = Math.min(workBudget, km - minimumEasy);
        const easyKm = minimalEasy ? minimumEasy : Math.min(km - workKm, 2400 / paces.easy.slow);
        const easy = easyParts(easyKm);
        const parts = [segment('warmup', 'Calienta suave', easy.warmup, paces.easy), segment('run', 'Ritmo sostenido continuo', workKm, workPace), segment('cooldown', 'Termina suave', easy.cooldown, paces.easy)];
        return finish(makeSession(date, type, profile.kind === 'race' ? 'Ritmo de carrera continuo' : 'Tempo continuo', `Corre ${formatKm(workKm)} km sin pausas a ${formatClock(workMid)}/km. Calienta antes y termina suave.`, parts, workPace, undefined, profile));
    }
    // Intervals are timed per repetition; all pace calculations remain seconds/km.
    let repKm = type === 'tempo' ? input.methodId === 'hansons' ? 2 : input.methodId === 'pfitzinger' ? 1.5 : 1 : shortReps ? .4 : 1;
    if (type === 'intervals' && input.methodId === 'mcmillan' && !shortReps)
        repKm = .8;
    if (type === 'intervals' && input.methodId === 'tinman')
        repKm = [.8, 1, 1.2][number % 3];
    if (type === 'intervals' && input.methodId === 'higdon') repKm = .4;
    if (input.methodId === 'ritmo') repKm = type === 'tempo' ? workBudget >= 4 ? 2 : 1 : shortReps ? .2 : Math.max(.2, Math.min(1.2, Math.floor(240 / workPace.slow * 5) / 5));
    // Metric adaptation of Hansons' mile-based strength work; not VO2max intervals.
    if (lateHansons) repKm = 1.6;
    if (activation)
        repKm = type === 'tempo' ? .5 : .2;
    if (type === 'tempo' && workBudget < 2 * repKm)
        repKm = .5;
    if (type === 'tempo' && policy.specificIntervals) {
        while (repKm * workPace.slow > policy.repetitionLimitSeconds && repKm > .2) repKm = Math.round((repKm - .2) * 10) / 10;
    }
    if (type === 'intervals') {
        while (profile.limitSeconds !== null && repKm * workPace.slow > profile.limitSeconds && repKm > .2)
            repKm = Math.round((repKm - .2) * 10) / 10;
        if (repKm * workMid < 60 && !shortReps && input.methodId !== 'higdon')
            repKm = Math.min(1.2, repKm + .2);
        // Reduced weeks retain at least two shorter repetitions within the quality budget.
        if (workBudget < 2 * repKm)
            repKm = Math.max(.2, Math.floor(workBudget / 2 * 5) / 5);
    }
    const minimumRepKm = policy.minimumRepetitionSeconds === null ? type === 'tempo' ? .5 : .2 : Math.ceil(policy.minimumRepetitionSeconds / workPace.fast * 5) / 5;
    repKm = Math.max(minimumRepKm, repKm);
    const recoveryAt = distance => recoveryFor(profile, policy, input.methodId, workMid * distance, number, recoveryMid);
    let recoverySeconds = recoveryAt(repKm);
    while (repKm > minimumRepKm && repKm * 2 + recoverySeconds / recoveryMid + minimumEasy > km + 1e-6) {
        repKm = type === 'tempo' ? repKm > 1 ? 1 : .5 : Math.round((repKm - .2) * 10) / 10;
        repKm = Math.max(minimumRepKm, repKm);
        recoverySeconds = recoveryAt(repKm);
    }
    let count = Math.min(10, Math.floor(workBudget / repKm));
    if (input.methodId === 'ritmo' && phase === 'recovery' && count > 2) count--;
    while (count >= 2 && count * repKm + (count - 1) * recoverySeconds / recoveryMid + minimumEasy > km + 1e-6)
        count--;
    if (count < 2)
        return continuous(date, 'easy', km, paces, input);
    const recoveryKm = (count - 1) * recoverySeconds / recoveryMid;
    const easyKm = minimalEasy ? minimumEasy : Math.min(Math.max(minimumEasy, km - count * repKm - recoveryKm), 2400 / paces.easy.slow);
    const { warmup, cooldown } = easyParts(easyKm);
    const parts = [segment('warmup', 'Calienta suave', warmup, paces.easy)];
    for (let index = 0; index < count; index++) {
        parts.push(segment('run', `Tramo ${index + 1} de ${count}`, repKm, workPace));
        if (index < count - 1)
            parts.push({ kind: 'recover', label: 'Recupera trotando', distanceKm: recoverySeconds / recoveryMid, durationSeconds: recoverySeconds, pace: { fast: recoveryMid, slow: recoveryMid }, referencePace: recoveryMid });
    }
    parts.push(segment('cooldown', 'Termina suave', cooldown, paces.easy));
    const distanceLabel = repKm < 1 ? `${Math.round(repKm * 1000)} m` : `${formatKm(repKm)} km`;
    return finish(makeSession(date, type, `Corre ${count} veces ${distanceLabel}`, `Tiempo por tramo: ${formatClock(workMid * repKm)}. Trota ${formatClock(recoverySeconds)} entre tramos.`, parts, workPace, { count, distanceMeters: repKm * 1000, workSeconds: { fast: workPace.fast * repKm, slow: workPace.slow * repKm }, referenceWorkSeconds: workMid * repKm, recoverySeconds }, profile));
}
export function generateWeek(input, paces, index, options = {}) {
    const number = index + (input.blockOffset ?? 0) * 4;
    if (input.methodId === 'ritmo') return generateRitmoWeek(input, paces, number, options);
    const factor = options.volumeFactor ?? [1, 1.04, 1.08, .85][index] * ((input.blockOffset ?? 0) ? 1.08 : 1);
    const weeklyKm = input.weeklyKm * factor;
    const pattern = weekPattern(input.daysPerWeek);
    const methodWeights = { daniels: [1.25, 1.15, 1.15, 2.2], higdon: [1.1, 1, 1.2, 2.3], hansons: [1.1, 1.5, 1, 2], pfitzinger: [.9, 1, 1.5, 2.2], mcmillan: [1.3, 1.2, 1.15, 2.3], tinman: [1.35, 1.1, 1.1, 2], first: [1.4, 1.4, .8, 2.5] };
    const [intervalWeight, tempoWeight, mediumWeight, longWeight] = methodWeights[input.methodId];
    const weights = { rest: 0, cross: 0, race: 0, easy: 0, medium: mediumWeight, long: longWeight, intervals: intervalWeight, tempo: tempoWeight };
    const weightSum = sum(pattern.map(type => weights[type]));
    const distances = pattern.map(type => weights[type] / weightSum * weeklyKm);
    const longIndex = pattern.indexOf('long');
    const longFraction = input.methodId === 'first' ? .43 : input.methodId === 'hansons' ? .28 : input.methodId === 'higdon' ? .35 : input.daysPerWeek === 3 ? .40 : .30;
    const excess = Math.max(0, distances[longIndex] - weeklyKm * longFraction);
    distances[longIndex] -= excess;
    const otherWeight = sum(pattern.map((type, day) => day === longIndex ? 0 : weights[type]));
    distances.forEach((distance, day) => { if (day !== longIndex)
        distances[day] = distance + excess * weights[pattern[day]] / otherWeight; });
    if (input.daysPerWeek === 6) {
        // Redistribute endurance volume; adding a day does not add kilometres or quality work.
        const recoveryKm = weeklyKm * .08;
        const enduranceKm = sum([1, 4, 5].map(day => distances[day]));
        for (const day of [1, 4, 5]) distances[day] *= (enduranceKm - recoveryKm) / enduranceKm;
        distances[2] = recoveryKm;
    }
    // Keep time-based warm-up/cooldown when volume tapers. Redistribute existing
    // endurance kilometres instead of adding volume or silently dropping quality.
    const easyMid = referencePace(paces.easy);
    const minimumEasy = Math.max(2, 900 / easyMid);
    const recoveryMid = referencePace(paces.recovery);
    const intervalProfile = workProfile(paces, input.methodId, { distanceKm: input.distanceKm, week: number + 1, short: usesShortReps(input.methodId, number, options.raceWeek, options.stage), activation: options.raceWeek });
    const intervalPolicy = qualityPolicy(intervalProfile, input.methodId, { distanceKm: input.distanceKm, activation: options.raceWeek });
    const minimumRep = intervalPolicy.minimumRepetitionSeconds === null ? .2 : Math.ceil(intervalPolicy.minimumRepetitionSeconds / intervalProfile.pace.fast * 5) / 5;
    const minimums = { intervals: Math.max(options.raceWeek ? 2.6 : 3.2, minimumEasy + 2 * minimumRep + recoveryFor(intervalProfile, intervalPolicy, input.methodId, minimumRep * referencePace(intervalProfile.pace), number, recoveryMid) / recoveryMid),
        tempo: minimumEasy + (['hansons', 'first'].includes(input.methodId) || input.methodId === 'higdon' && options.raceWeek ? .4 : 1 + 60 / recoveryMid) };
    const qualityDays = [0, 3];
    const additions = qualityDays.map(day => Math.max(0, minimums[pattern[day]] - distances[day]));
    const required = sum(additions);
    const donors = pattern.map((type, day) => ['medium', 'long', 'easy'].includes(type) ? day : -1).filter(day => day >= 0);
    const available = sum(donors.map(day => Math.max(0, distances[day] - .2)));
    if (required > 0 && required <= available) {
        qualityDays.forEach((day, index) => { distances[day] += additions[index]; });
        for (const day of donors) distances[day] -= required * Math.max(0, distances[day] - .2) / available;
    }
    const startDate = plusDays(input.startDate, number * 7);
    let effectiveWeeklyKm = weeklyKm;
    const hardScale = options.qualityScale ?? 1;
    let days = [];
    for (let attempt = 0; attempt < 30; attempt++) {
        days = Array.from({ length: 7 }, (_, dayOffset) => {
            const date = plusDays(startDate, dayOffset);
            const day = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
            const type = pattern[day];
            const km = input.methodId === 'daniels' && type === 'long' ? Math.min(distances[day], effectiveWeeklyKm * .3) : distances[day];
            return type === 'intervals' || type === 'tempo' ? quality(date, type, km, effectiveWeeklyKm, number, input, paces, hardScale, options.raceWeek, options.phase, options.stage) : continuous(date, type, km, paces, input);
        });
        const actualKm = sum(days.map(day => day.distanceKm));
        const raceAdjustedKm = options.raceWeek ? actualKm - days.find(day => day.type === 'long').distanceKm + input.distanceKm : actualKm;
        const budgetKm = Math.min(actualKm, raceAdjustedKm);
        if (effectiveWeeklyKm > budgetKm + .000001) {
            effectiveWeeklyKm = budgetKm;
            continue;
        }
        break;
    }
    const totalSeconds = sum(days.map(day => day.durationSeconds));
    return { number: number + 1, startDate, endDate: plusDays(startDate, 6), days, totalKm: sum(days.map(day => day.distanceKm)), totalSeconds, qualityPercent: totalSeconds ? 100 * sum(days.map(day => day.hardSeconds)) / totalSeconds : 0 };
}

function generateRitmoWeek(input, paces, number, options, effectiveWeeklyKm = input.weeklyKm * (options.volumeFactor ?? 1), attempt = 0) {
    const weeklyKm = input.weeklyKm * (options.volumeFactor ?? 1);
    const startDate = plusDays(input.startDate, number * 7);
    const phase = options.phase ?? 'build';
    const stage = options.stage ?? (number < 2 ? 'base' : 'development');
    const dates = Array.from({ length: 7 }, (_, day) => plusDays(startDate, day));
    const weekday = date => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
    const on = day => dates.find(date => weekday(date) === day);
    // Construct quality first from source-based budgets, including every jog and
    // warm-up/cooldown. Endurance receives the remaining mileage.
    const monday = quality(on(0), 'intervals', weeklyKm, effectiveWeeklyKm, number, input, paces, 1, options.raceWeek, phase, stage, true);
    const thursday = quality(on(3), 'tempo', weeklyKm, effectiveWeeklyKm, number, input, paces, 1, options.raceWeek, phase, stage, true);
    if (!isQualitySession(monday) || !isQualitySession(thursday)) throw new Error('Tu base no permite dos sesiones de series con sus calentamientos y recuperaciones.');
    // Daniels' published ceiling is a conservative guard, not a PubMed optimum.
    const long = continuous(on(5), 'long', Math.min(effectiveWeeklyKm * .30, 9000 / paces.long.slow), paces, input);
    const remaining = weeklyKm - monday.distanceKm - thursday.distanceKm - long.distanceKm;
    const enduranceDays = input.daysPerWeek === 6 ? 3 : 2;
    if (remaining < enduranceDays * .2) throw new Error('Tu base no permite dos sesiones de series y rodajes en cinco/seis días.');
    const each = remaining / enduranceDays;
    const days = dates.map(date => {
        const day = weekday(date);
        return day === 0 ? monday : day === 3 ? thursday : day === 5 ? long : continuous(date, day === 1 || day === 4 ? 'medium' : day === 2 && input.daysPerWeek === 6 ? 'easy' : 'rest', each, paces, input);
    });
    const totalSeconds = sum(days.map(day => day.durationSeconds));
    const totalKm = sum(days.map(day => day.distanceKm));
    const budgetKm = Math.min(totalKm, options.raceWeek ? totalKm - long.distanceKm + input.distanceKm : totalKm);
    if (budgetKm < effectiveWeeklyKm - 1e-6 && attempt < 30) return generateRitmoWeek(input, paces, number, options, budgetKm, attempt + 1);
    return { number: number + 1, startDate, endDate: plusDays(startDate, 6), days, totalKm, totalSeconds, qualityPercent: totalSeconds ? 100 * sum(days.map(day => day.hardSeconds)) / totalSeconds : 0 };
}
export function createRaceSession(date, input) {
    const pace = input.goalSeconds / input.distanceKm;
    return makeSession(date, 'race', 'Día de carrera', `Corre ${formatKm(input.distanceKm)} km. Objetivo: ${formatClock(input.goalSeconds)}.`, [segment('run', 'Carrera objetivo', input.distanceKm, { fast: pace, slow: pace })], { fast: pace, slow: pace });
}
export function createPlan(raw) {
    const input = parsePlanInput(raw);
    const calculator = createCalculator(input);
    const { paces } = calculator;
    const weeks = Array.from({ length: 4 }, (_, index) => generateWeek(input, paces, index));
    const alerts = [...calculator.alerts];
    if (input.requestedWeeklyKm > input.weeklyKm) alerts.push(`La referencia de ${formatKm(input.requestedWeeklyKm)} km se ajusta a tus ${formatKm(input.weeklyKm)} km semanales realmente realizados.`);
    if (weeks.some(week => week.days.some(day => [0, 3].includes((new Date(`${day.date}T12:00:00Z`).getUTCDay() + 6) % 7) && !isQualitySession(day))))
        throw new Error('Este volumen no permite dos sesiones de series dentro de los límites del bloque. Revisa los kilómetros semanales.');
    const requestedKm = input.weeklyKm * (input.blockOffset ? 1.08 : 1);
    if (weeks[0].totalKm < requestedKm * .8)
        throw new Error('Ese volumen no cabe en esta distribución sin sesiones demasiado largas. Reduce los kilómetros o elige más días de carrera.');
    if (weeks[0].totalKm < requestedKm - .5)
        alerts.push(`Este bloque programa ${formatKm(weeks[0].totalKm)} km en la primera semana para respetar los límites de duración de las sesiones.`);
    if ((input.methodId === 'hansons' || input.methodId === 'higdon') && input.distanceKm < 20)
        alerts.push('Para esta distancia se adaptan los principios del método; no se reproduce un plan oficial.');
    if (input.weeklyKm < 20)
        alerts.push('Con este volumen, algunas sesiones de calidad se convierten en rodajes suaves.');
    return { ...calculator, weeks, totalKm: sum(weeks.map(week => week.totalKm)), totalSeconds: sum(weeks.map(week => week.totalSeconds)), alerts };
}

export function isQualitySession(session) {
    return (session.type === 'intervals' || session.type === 'tempo') && session.hardSeconds > 0;
}
