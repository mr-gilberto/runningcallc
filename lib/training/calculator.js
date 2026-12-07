// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import { getMethod } from './methods.js';
import { calculatePaces, referencePace } from './pacing.js';
import { buildSeriesCatalogue } from './pace-guide.js';
const DISTANCES = [5, 10, 21.0975, 42.195];
const validSeconds = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 86400;
export function parseCalculatorInput(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        throw new Error('Introduce los datos del objetivo.');
    const value = raw;
    if (typeof value.distanceKm !== 'number' || !DISTANCES.includes(value.distanceKm))
        throw new Error('Elige 5 km, 10 km, medio maratón o maratón. La distancia debe estar en kilómetros.');
    if (!validSeconds(value.goalSeconds))
        throw new Error('Introduce un tiempo objetivo válido en segundos.');
    const method = getMethod(value.methodId);
    const input = { distanceKm: value.distanceKm, goalSeconds: value.goalSeconds, methodId: method.id };
    if (value.fitness !== undefined && value.fitness !== null) {
        const fitness = value.fitness;
        if (typeof fitness !== 'object' || Array.isArray(fitness) || typeof fitness.distanceKm !== 'number' || !DISTANCES.includes(fitness.distanceKm) || !validSeconds(fitness.seconds))
            throw new Error('Introduce una distancia y un tiempo válidos para tu marca reciente.');
        input.fitness = { distanceKm: fitness.distanceKm, seconds: fitness.seconds };
    }
    if (value.currentWeeklyKm !== undefined) {
        if (typeof value.currentWeeklyKm !== 'number' || !Number.isFinite(value.currentWeeklyKm) || value.currentWeeklyKm < 8 || value.currentWeeklyKm > 250) throw new Error('Revisa los kilómetros realmente realizados por semana.');
        input.currentWeeklyKm = value.currentWeeklyKm;
    }
    return input;
}
export function createCalculator(raw) {
    const input = parseCalculatorInput(raw);
    const method = getMethod(input.methodId);
    const { paces, vdot, raceBasis, raceAlert } = calculatePaces(input);
    const series = buildSeriesCatalogue(paces, input.methodId, { distanceKm: input.distanceKm });
    const distance = input.distanceKm < 15 ? 8 : 12;
    const definitions = [
        { label: 'Rodaje suave', pace: paces.easy, example: '5 km continuos', distanceKm: 5, unit: 'en total' },
        { label: 'Rodaje medio', pace: paces.medium, example: '8 km continuos', distanceKm: 8, unit: 'en total' },
        { label: 'Tirada larga', pace: paces.long, example: `${distance} km continuos`, distanceKm: distance, unit: 'en total' },
        { label: 'Carrera sostenida', pace: paces.threshold, example: '1 km de trabajo', distanceKm: 1, unit: 'por tramo' },
        { label: 'Series largas', pace: paces.interval, example: '1,000 m de trabajo', distanceKm: 1, unit: 'por tramo' },
        { label: 'Tramos rápidos cortos', pace: series.short[0].pace, example: '400 m de trabajo', distanceKm: .4, unit: 'por tramo' }
    ];
    const examples = definitions.map(example => ({
        label: example.label, pace: example.pace, example: example.example, unit: example.unit,
        time: { fast: example.pace.fast * example.distanceKm, slow: example.pace.slow * example.distanceKm },
        referencePace: referencePace(example.pace), referenceTime: referencePace(example.pace) * example.distanceKm
    }));
    return {
        method, paceBasis: input.fitness ? 'recent' : 'goal', raceBasis,
        fitnessReference: input.fitness ?? null,
        target: { distanceKm: input.distanceKm, seconds: input.goalSeconds, pace: input.goalSeconds / input.distanceKm },
        vdot, paces, examples, series,
        alerts: [...(input.fitness ? [] : ['Estos ritmos proyectan tu objetivo. Una marca reciente permite ajustarlos a tu condición actual.']), ...(raceAlert ? [raceAlert] : [])]
    };
}
