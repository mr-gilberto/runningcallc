import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyseGpx, parseGpxTrack, simulateCourse, minettiCost, COURSE_LIMITS } from '../lib/training/course.js';

const point = (lat: number, lon: number, elevation?: number) => `<trkpt lat="${lat}" lon="${lon}">${elevation === undefined ? '' : `<ele>${elevation}</ele>`}</trkpt>`;
const gpx = (...tracks: string[]) => `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk>${tracks.map(track => `<trkseg>${track}</trkseg>`).join('')}</trk></gpx>`;
const slope = (rise: number, start = 100) => gpx(Array.from({ length: 11 }, (_, i) => point(0, i * .0004, start + rise * i / 10)).join(''));

test('flat GPX keeps haversine distance and simulated time, including below-sea-level elevations', () => {
  const route = analyseGpx(slope(0, -100));
  assert.ok(Math.abs(route.distanceKm - .4447803) < .00001);
  assert.equal(route.ascentM, 0); assert.equal(route.descentM, 0);
  assert.equal(route.energyFactor, 1);
  const scenario = simulateCourse(3000, route);
  assert.equal(scenario.seconds, 3000);
  assert.match(scenario.label, /no es un pronóstico validado/);
  assert.equal('predictionInterval' in scenario, false);
});

test('uphill and downhill energy costs are asymmetric and use decimal grade', () => {
  assert.equal(minettiCost(0), 3.6);
  assert.ok(Math.abs(minettiCost(.05) - 4.6851960625) < 1e-10);
  const uphill = analyseGpx(slope(6)), downhill = analyseGpx(slope(-6));
  assert.ok(uphill.ascentM !== null && downhill.descentM !== null);
  assert.ok(uphill.ascentM >= 3 && uphill.ascentM <= 6);
  assert.ok(downhill.descentM >= 3 && downhill.descentM <= 6);
  assert.ok(uphill.energyFactor !== null && downhill.energyFactor !== null);
  assert.ok(uphill.energyFactor > 1); assert.ok(downhill.energyFactor < 1);
  assert.ok(uphill.energyFactor + downhill.energyFactor > 2);
  const scenario = simulateCourse(3000, uphill);
  assert.ok(scenario.seconds !== null && scenario.seconds > 3000);
  assert.throws(() => minettiCost(5));
});

test('missing or partially missing elevations preserve distance without inventing altitude', () => {
  for (const text of [gpx(point(0, 0) + point(0, .001)), gpx(point(0, 0, 100) + point(0, .001))]) {
    const route = analyseGpx(text);
    assert.ok(route.distanceKm > .1);
    assert.equal(route.ascentM, null); assert.equal(route.descentM, null);
    assert.equal(route.energyFactor, null); assert.equal(simulateCourse(3000, route).seconds, null);
    assert.ok(route.segments.every((segment: { grade: number | null }) => segment.grade === null));
    assert.match(route.warnings.join(' '), /Faltan altitudes/);
  }
});

test('separate trkseg never bridge geographic or elevation discontinuities', () => {
  const first = point(0, 0, 0) + point(0, .001, 0);
  const second = point(40, 40, 1000) + point(40, 40.001, 1000);
  const route = analyseGpx(gpx(first, second));
  const separateDistance = analyseGpx(gpx(first)).distanceKm + analyseGpx(gpx(second)).distanceKm;
  assert.ok(Math.abs(route.distanceKm - separateDistance) < 1e-12);
  assert.equal(route.ascentM, 0); assert.equal(route.descentM, 0);
  assert.ok(route.distanceKm < .25);
  assert.ok(route.segments.some((segment: { trackSegment: number }) => segment.trackSegment === 1));
});

test('strong gradients and sparse samples remain descriptive with no time conversion', () => {
  const steep = analyseGpx(gpx(point(0, 0, 0) + point(0, .001, 20)));
  assert.equal(steep.energyFactor, null);
  assert.match(steep.warnings.join(' '), /superiores al 8 %/);
  assert.equal(simulateCourse(3000, steep).seconds, null);
  const sparse = analyseGpx(gpx(point(0, 0, 0) + point(0, .01, 0)));
  assert.equal(sparse.energyFactor, null);
  assert.match(sparse.warnings.join(' '), /500 m/);
});

test('namespace prefixes and explicit native-parser injection work without Node DOM globals', () => {
  const text = '<g:gpx xmlns:g="http://www.topografix.com/GPX/1/1"><g:trk><g:trkseg><g:trkpt lat="0" lon="0"><g:ele>0</g:ele></g:trkpt><g:trkpt lat="0" lon="0.001"><g:ele>0</g:ele></g:trkpt></g:trkseg></g:trk></g:gpx>';
  assert.equal(parseGpxTrack(text, null)[0].length, 2);
  let called = false;
  const parser = { parseFromString(input: string, mime: string) {
    called = true; assert.equal(input, text); assert.equal(mime, 'application/xml');
    return { documentElement: {}, getElementsByTagName: () => [] };
  } };
  assert.equal(parseGpxTrack(text, parser)[0][1].elevationM, 0);
  assert.equal(called, true);
});

test('reject malformed XML, external entities, invalid coordinates and elevations', () => {
  const invalid = ['', '<gpx><trk></gpx>', '<gpx/><gpx/>', '<html/>', '<!DOCTYPE gpx SYSTEM "https://example.com/data"><gpx/>',
    gpx(point(91, 0, 0) + point(0, 0, 0)),
    gpx('<trkpt lat="NaN" lon="0"/>' + point(0, .001, 0)),
    gpx('<trkpt lat="0" lon="0"><ele>bad</ele></trkpt>' + point(0, .001, 0)),
    gpx('<trkpt lat="0" lat="1" lon="0"/>' + point(0, .001, 0)),
    gpx('<trkpt lat="0" lon="0"><ele/></trkpt>' + point(0, .001, 0)),
    gpx(point(0, 0, 0) + point(0, 0, 0)),
    gpx('<trkpt lat="0" lon="&unknown;"/>' + point(0, .001, 0))];
  for (const text of invalid) assert.throws(() => analyseGpx(text), text);
  for (const seconds of [0, -1, NaN, Infinity]) assert.throws(() => simulateCourse(seconds, analyseGpx(slope(0))));
});

test('bound file bytes, UTF-8 bytes and point count before expensive analysis', () => {
  assert.throws(() => parseGpxTrack(' '.repeat(COURSE_LIMITS.maxBytes + 1)), /5 MiB/);
  assert.throws(() => parseGpxTrack('é'.repeat(COURSE_LIMITS.maxBytes / 2 + 1)), /5 MiB/);
  assert.throws(() => parseGpxTrack(gpx(point(0, 0, 0).repeat(COURSE_LIMITS.maxPoints + 1))), /50 000 puntos/);
});
