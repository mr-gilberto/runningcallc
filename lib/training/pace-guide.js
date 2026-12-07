// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import { referencePace } from './pacing.js';
const SHORT_DISTANCES = [200, 300, 400, 500, 600];
const LONG_DISTANCES = [600, 800, 1000, 1200, 1600, 2000];
export function splitReference(pace, distanceMeters, durationLimitSeconds = Number.POSITIVE_INFINITY) {
    if (!Number.isFinite(distanceMeters) || distanceMeters <= 0)
        throw new Error('La distancia del tramo debe ser mayor que cero.');
    const reference = referencePace(pace);
    const km = distanceMeters / 1000;
    const seconds = { fast: pace.fast * km, slow: pace.slow * km };
    const withinDuration = seconds.slow <= durationLimitSeconds;
    const minutes = durationLimitSeconds / 60;
    return {
        distanceMeters, pace: { ...pace }, referencePace: reference, seconds,
        referenceSeconds: reference * km, withinDuration,
        durationNote: withinDuration ? null : `${seconds.fast > durationLimitSeconds ? 'Supera' : 'Puede superar'} ${minutes} min de trabajo`
    };
}
export function buildSeriesCatalogue(paces) {
    return {
        short: SHORT_DISTANCES.map(distance => splitReference(paces.repetition, distance, 120)),
        long: LONG_DISTANCES.map(distance => ({
            distanceMeters: distance,
            fast: splitReference(paces.interval, distance, 300),
            controlled: splitReference(paces.threshold, distance)
        }))
    };
}
