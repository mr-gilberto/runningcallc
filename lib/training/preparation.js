// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import { createCalculator } from './calculator.js';
import { createRaceSession, generateWeek, parsePlanInput, isQualitySession } from './planner.js';
import { formatKm } from './format.js';
// Product defaults for runners with an established training base, not author-specific promises.
export function recommendedPreparationWeeks(distanceKm, methodId = 'daniels') {
    if (methodId === 'hansons' && distanceKm >= 20) return 18;
    if (methodId === 'pfitzinger' && distanceKm >= 20) return distanceKm < 30 ? 11 : 16;
    if (methodId === 'first') return distanceKm <= 10 ? 12 : 16;
    return distanceKm <= 10 ? 8 : distanceKm < 30 ? 12 : 18;
}
export function preparationLoad(index, weeks, distanceKm) {
    const remaining = weeks - index - 1;
    if (remaining === 0)
        return { factor: .65, phase: 'race', qualityScale: .5 };
    if (remaining === 1)
        return { factor: .85, phase: 'taper', qualityScale: .8 };
    if (distanceKm >= 30 && remaining === 2)
        return { factor: .95, phase: 'taper', qualityScale: .9 };
    const cycle = index % 4;
    return { factor: [1, 1.04, 1.08, .85][cycle] * Math.min(1.16, 1 + Math.floor(index / 4) * .04), phase: cycle === 3 ? 'recovery' : 'build', qualityScale: 1 };
}
export function createPreparation(raw) {
    // A fixed Monday keeps the legacy dated API compatible. Dates never enter the relative contract.
    const input = parsePlanInput({ ...raw, startDate: '2000-01-03', blockOffset: 0 });
    const recommendedWeeks = recommendedPreparationWeeks(input.distanceKm, input.methodId);
    const count = raw.weeks ?? recommendedWeeks;
    if (!Number.isInteger(count) || count < 4 || count > 24)
        throw new Error('Elige entre 4 y 24 semanas de preparación.');
    const calculator = createCalculator(input);
    const weeks = Array.from({ length: count }, (_, index) => {
        const remaining = count - index - 1;
        const load = input.methodId === 'ritmo' ? {
            // Two-step exponential taper to 50%: a concrete choice within the
            // published 41–60% reduction, not a universal optimal individual dose.
            factor: remaining < 2 ? Math.pow(.5, (2 - remaining) / 2) : 1,
            phase: remaining === 0 ? 'race' : remaining === 1 ? 'taper' : index % 4 === 3 && remaining > 3 ? 'recovery' : 'build', qualityScale: 1
        } : preparationLoad(index, count, input.distanceKm);
        const stage = index < 2 ? 'base' : remaining < 4 ? 'specific' : 'development';
        const week = generateWeek(input, calculator.paces, index, { volumeFactor: load.factor, qualityScale: load.qualityScale, raceWeek: load.phase === 'race', phase: load.phase, stage });
        if ([0, 3].some(day => !isQualitySession(week.days[day])))
            throw new Error('Este volumen no permite dos sesiones de series durante la preparación. Revisa los kilómetros semanales.');
        const days = week.days.map((session, weekday) => {
            const selected = load.phase === 'race' && weekday === 5 ? createRaceSession(session.date, input) : session;
            const { date: _date, ...relative } = selected;
            return { ...relative, id: `week-${index + 1}-day-${weekday}`, weekday };
        });
        return {
            number: index + 1, weeksToRace: count - index - 1, phase: load.phase, stage, days,
            totalKm: days.reduce((total, day) => total + day.distanceKm, 0),
            totalSeconds: days.reduce((total, day) => total + day.durationSeconds, 0),
            qualityPercent: 100 * days.reduce((total, day) => total + day.hardSeconds, 0) / days.filter(day => day.type !== 'race').reduce((total, day) => total + day.durationSeconds, 0),
        };
    });
    if (weeks[0].totalKm < input.weeklyKm * .8)
        throw new Error('Ese volumen no cabe en esta distribución sin sesiones demasiado largas. Reduce los kilómetros semanales.');
    const alerts = [...calculator.alerts];
    if (input.requestedWeeklyKm > input.weeklyKm) alerts.push(`La referencia de ${formatKm(input.requestedWeeklyKm)} km se ajusta a tus ${formatKm(input.weeklyKm)} km semanales realmente realizados.`);
    if (weeks[0].totalKm < input.weeklyKm - .5)
        alerts.push(`La primera semana programa ${formatKm(weeks[0].totalKm)} km para respetar los límites de duración.`);
    alerts.push('Preparación orientativa para quien ya entrena con regularidad. La duración no garantiza alcanzar el objetivo.');
    if (count < recommendedWeeks)
        alerts.push(`Elegiste menos de las ${recommendedWeeks} semanas de referencia para esta distancia.`);
    return { ...calculator, daysPerWeek: input.daysPerWeek, recommendedWeeks, weeks, alerts, totalKm: weeks.reduce((total, week) => total + week.totalKm, 0), totalSeconds: weeks.reduce((total, week) => total + week.totalSeconds, 0) };
}
