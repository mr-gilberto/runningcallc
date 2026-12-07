// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import { referencePace } from './pacing.js';
import { workProfile } from './work-profile.js';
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
        durationLimitSeconds: Number.isFinite(durationLimitSeconds) ? durationLimitSeconds : null,
        durationNote: withinDuration ? null : `${seconds.fast > durationLimitSeconds ? 'Supera' : 'Puede superar'} ${minutes} min de trabajo`
    };
}
export function shorterSeriesReference(row) {
    if (row.withinDuration || !Number.isFinite(row.durationLimitSeconds) || row.durationLimitSeconds <= 0) return null;
    const distances = [...new Set([...SHORT_DISTANCES, ...LONG_DISTANCES])].sort((a, b) => b - a);
    for (const distance of distances) {
        if (distance >= row.distanceMeters) continue;
        const candidate = splitReference(row.pace, distance, row.durationLimitSeconds);
        if (candidate.withinDuration) return candidate;
    }
    return null;
}
export function buildSeriesCatalogue(paces, methodId = 'daniels', options = {}) {
    // A short distance does not automatically mean Daniels repetition intensity.
    // Keep the table aligned with each method's actual interval work in the plan.
    const shortProfile = workProfile(paces, methodId, { ...options, short: true });
    const longProfile = workProfile(paces, methodId, options);
    const sustainedProfile = workProfile(paces, methodId, { ...options, tempo: true });
    const sustainedDistances = sustainedProfile.limitSeconds === null ? [1000, 1600, 2000, 3000, 5000] : [...new Set([...SHORT_DISTANCES, ...LONG_DISTANCES])].sort((a, b) => a - b);
    return {
        shortProfile, longProfile, sustainedProfile,
        sustained: sustainedDistances.map(distance => splitReference(sustainedProfile.pace, distance, sustainedProfile.limitSeconds ?? Infinity)),
        short: SHORT_DISTANCES.map(distance => splitReference(shortProfile.pace, distance, shortProfile.limitSeconds ?? Infinity)),
        long: LONG_DISTANCES.map(distance => ({
            distanceMeters: distance,
            fast: splitReference(longProfile.pace, distance, longProfile.limitSeconds ?? Infinity),
            controlled: splitReference(paces.threshold, distance)
        }))
    };
}
