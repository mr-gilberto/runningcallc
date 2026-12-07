// Native browser ES module. Durations: seconds; distance: km; pace: seconds/km.
import formulas from './vendor/vdot-runner.mjs';
import { vickersMarathon } from './forecast.js';
export const midPace = (range) => (range.fast + range.slow) / 2;
// A convenient guide within the original range; not an author's unique ideal pace.
// Fixed intensities retain their original value to preserve official comparisons.
export function referencePace(pace) {
    if (!Number.isFinite(pace.fast) || !Number.isFinite(pace.slow) || pace.fast <= 0 || pace.slow < pace.fast)
        throw new Error('El rango de ritmo no es válido.');
    return Math.min(pace.slow, Math.max(pace.fast, Math.round(midPace(pace) / 5) * 5));
}
const range = (fast, slow = fast) => ({ fast: Math.min(fast, slow), slow: Math.max(fast, slow) });
const slowerBy = (pace, fast, slow) => range(pace + fast, pace + slow);
const MILE_KM = 1.609344;
// UI controls use the same fitness limits as goal validation; no new training rule.
export function goalTimeBounds(distanceKm) {
    if (!Number.isFinite(distanceKm) || distanceKm <= 0)
        throw new Error('La distancia debe ser mayor que cero.');
    return {
        minSeconds: Math.ceil(formulas.predictTimeDaniels(distanceKm * 1000, 100)),
        maxSeconds: Math.floor(formulas.predictTimeDaniels(distanceKm * 1000, 15))
    };
}
export function calculatePaces(input) {
    const goalVdot = formulas.vdotFromRace(input.distanceKm * 1000, input.goalSeconds);
    if (!Number.isFinite(goalVdot) || goalVdot < 15 || goalVdot > 100)
        throw new Error('El tiempo objetivo queda fuera del rango de cálculo. Revisa horas, minutos y segundos.');
    const performance = input.fitness ?? { distanceKm: input.distanceKm, seconds: input.goalSeconds };
    const vdot = formulas.vdotFromRace(performance.distanceKm * 1000, performance.seconds);
    if (!Number.isFinite(vdot) || vdot < 15 || vdot > 100)
        throw new Error('El tiempo introducido queda fuera del rango de cálculo (nivel equivalente entre 15 y 100).');
    const at = (fraction) => 60000 / formulas.velocityAtPct(vdot, fraction);
    const raceAt = (km) => formulas.predictTimeDaniels(km * 1000, vdot) / km;
    let racePace = input.fitness ? raceAt(input.distanceKm) : input.goalSeconds / input.distanceKm;
    let raceBasis = input.fitness ? 'equivalence' : 'goal';
    let raceAlert = '';
    if (input.fitness && input.distanceKm === 42.195 && input.currentWeeklyKm !== undefined) {
        try {
            // Only specific marathon work changes. VDOT still controls I/R/easy intensities.
            racePace = Math.max(racePace, vickersMarathon(input.fitness, input.currentWeeklyKm) / 42.195);
            raceBasis = 'vickers';
            raceAlert = 'Ritmo específico de maratón estimado con Vickers y tus kilómetros reales, como ajuste propio de Ritmo. Hansons original prescribe ritmo objetivo. No cambia tus intensidades de velocidad ni acredita que el plan garantice esa marca.';
        } catch {
            raceAlert = 'No se puede aplicar Vickers a esta combinación de marca y volumen. El ritmo específico conserva la equivalencia VDOT; comprueba su viabilidad para maratón.';
        }
    }
    const paces = {
        easy: range(at(.70), at(.62)), recovery: range(at(.65), at(.59)),
        medium: range(at(.70), at(.67)), long: range(at(.70), at(.62)),
        threshold: range(at(.88)), interval: range(at(.975)), repetition: range(at(1.05)), race: range(racePace)
    };
    // Convert a sustainable race duration to pace with the common performance model.
    // This estimates the author's effort description, not a proprietary pace table.
    const sustainedFraction = (minutes) => .8 + .1894393 * Math.exp(-.012778 * minutes) + .2989558 * Math.exp(-.1932605 * minutes);
    if (input.methodId === 'pfitzinger') {
        paces.threshold = range(at(sustainedFraction(45)), at(sustainedFraction(60)));
    }
    if (input.methodId === 'tinman')
        paces.interval = range(at(sustainedFraction(30)), at(sustainedFraction(35)));
    applyMethodPaces(input.methodId, paces, raceAt, input.distanceKm);
    // Own method: support days between quality and the long run stay conversational.
    // A medium-length run is a duration category, not automatically a harder zone.
    if (input.methodId === 'ritmo') paces.medium = { ...paces.easy };
    return { paces, vdot, raceBasis, raceAlert };
}
function applyMethodPaces(method, paces, raceAt, distanceKm) {
    // FIRST's public simplified guide adds seconds PER MILE to current 5K pace.
    // Convert the increment, not the entire pace, to seconds per kilometre.
    if (method === 'first') {
        const fiveKm = raceAt(5);
        paces.interval = range(fiveKm);
        paces.threshold = slowerBy(fiveKm, 40 / MILE_KM, 50 / MILE_KM);
        paces.long = slowerBy(fiveKm, 75 / MILE_KM, 90 / MILE_KM);
    }
    if (method === 'higdon') {
        paces.interval = distanceKm === 21.0975 ? range(raceAt(5), raceAt(10)) : range(raceAt(5));
        // Higdon's half-marathon guidance adds 30–90 seconds PER MILE to HMP.
        if (distanceKm === 21.0975) paces.long = slowerBy(paces.race.fast, 30 / MILE_KM, 90 / MILE_KM);
    }
    if (method === 'mcmillan') paces.medium = { ...paces.long };
    if (method === 'hansons') {
        paces.interval = range(raceAt(5), raceAt(10));
        // Speed/strength and race-pace work are separate session types in the planner.
        paces.threshold = range(paces.race.fast);
    }
    if (method === 'pfitzinger') {
        // A 45–60 minute performance is the published reference for estimating LT.
        // All other ranges stay explicit physiological estimates, not copied tables.
        paces.interval = range(raceAt(5));
    }
}
