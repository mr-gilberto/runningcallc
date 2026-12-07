'use strict';
/*
 * vdot-runner
 * Running performance math: VDOT fitness score, race-time prediction, and
 * Daniels training paces. Implements Daniels & Gilbert (1979) and Riegel (1981).
 * Zero dependencies. Distances in metres, times in seconds, paces in seconds per km.
 *
 * These formulas power the free calculators at https://runnerapp.pro/tools
 * and the Smart Runner training app for iPhone and Apple Watch.
 */

// --- Daniels & Gilbert (1979) core equations ---

// Oxygen cost of running at velocity v (metres per minute).
function vo2OfVelocity(v) {
  return -4.60 + 0.182258 * v + 0.000104 * v * v;
}

// Fraction of VO2max sustainable for a race lasting t minutes.
function pctVO2maxOfDuration(t) {
  return 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
}

/**
 * VDOT fitness score from a race result.
 * @param {number} distanceMeters
 * @param {number} timeSeconds
 * @returns {number} VDOT
 */
function vdotFromRace(distanceMeters, timeSeconds) {
  const tMin = timeSeconds / 60;
  const v = distanceMeters / tMin;
  return vo2OfVelocity(v) / pctVO2maxOfDuration(tMin);
}

/**
 * Predicted finish time (seconds) at a distance for a given VDOT (Daniels model).
 */
function predictTimeDaniels(distanceMeters, vdot) {
  let lo = 1, hi = 600; // minutes
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const v = distanceMeters / mid;
    const implied = vo2OfVelocity(v) / pctVO2maxOfDuration(mid);
    if (implied > vdot) lo = mid; else hi = mid;
  }
  return ((lo + hi) / 2) * 60;
}

/**
 * Riegel (1981) endurance formula. T2 = T1 * (D2/D1)^exponent.
 */
function predictTimeRiegel(fromDistanceMeters, fromTimeSeconds, toDistanceMeters, exponent = 1.06) {
  return fromTimeSeconds * Math.pow(toDistanceMeters / fromDistanceMeters, exponent);
}

// Velocity (m/min) at a given fraction of VDOT (inverts the quadratic VO2 cost).
function velocityAtPct(vdot, pct) {
  const vo2 = pct * vdot;
  const a = 0.000104, b = 0.182258, c = -4.60 - vo2;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

// Daniels training-zone midpoints (% of VDOT).
const ZONES = { easy: 0.70, marathon: 0.84, threshold: 0.88, interval: 0.98, repetition: 1.05 };

/**
 * Daniels training paces from a VDOT, returned as seconds per kilometre.
 * @returns {{easy:number, marathon:number, threshold:number, interval:number, repetition:number}}
 */
function trainingPaces(vdot) {
  const out = {};
  for (const key in ZONES) {
    const v = velocityAtPct(vdot, ZONES[key]); // m/min
    out[key] = 60000 / v; // sec per km
  }
  return out;
}

// --- helpers ---

/** Convert seconds-per-km to seconds-per-mile. */
function perKmToPerMile(secPerKm) { return secPerKm * 1.609344; }

/** Format seconds as M:SS or H:MM:SS. */
function formatTime(sec) {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const pad = (n) => (n < 10 ? '0' : '') + n;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Format a pace (seconds per unit) as M:SS. */
function formatPace(secPerUnit) {
  const s = Math.round(secPerUnit), m = Math.floor(s / 60), r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

module.exports = {
  vo2OfVelocity, pctVO2maxOfDuration,
  vdotFromRace, predictTimeDaniels, predictTimeRiegel,
  trainingPaces, velocityAtPct,
  perKmToPerMile, formatTime, formatPace,
  ZONES,
};
