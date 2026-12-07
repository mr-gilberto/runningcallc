import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPlanId, loadTrainingLog, upsertTrainingRecord, exportTrainingLog, importTrainingLog, summarizeTrainingLog } from '../assets/training-log.js';
import { createPreparation } from '../lib/training/preparation.js';

const input = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', weeklyKm: 48, daysPerWeek: 5, weeks: 12 };
const planned = { title: 'Rodaje medio', type: 'medium', distanceKm: 8, durationSeconds: 2400, instruction: 'Corre de forma continua.', segments: [{ kind: 'run', distanceKm: 8, durationSeconds: 2400 }] };
const record = (overrides = {}) => ({ planId: getPlanId(input), week: 1, day: 1, date: '2026-12-07', status: 'completed', planned, actualKm: 8.2, actualSeconds: 2500, rpe: 5, notes: 'Sensación cómoda.', ...overrides });

function memoryStorage() {
  const values = new Map<string, string>();
  return { values, getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

test('plan identity is stable from effective inputs and separates every relevant variant', () => {
  const id = getPlanId(input);
  assert.match(id, /^plan-v1-[a-f0-9]{32}$/);
  assert.equal(id, getPlanId({ ...input, title: 'Otro título', paces: { easy: 123.4567 }, volumeLevel: 'different-label' }));
  const variants = [
    { distanceKm: 10 }, { goalSeconds: 5400 }, { methodId: 'higdon' }, { weeklyKm: 48.1 },
    { daysPerWeek: 6 }, { weeks: 11 }, { fitness: { distanceKm: 10, seconds: 3000 } },
  ];
  for (const variant of variants) assert.notEqual(getPlanId({ ...input, ...variant }), id);
  assert.equal(getPlanId({ ...input, fitness: { distanceKm: 10, seconds: 3000 } }), getPlanId({ ...input, fitness: { seconds: 3000, distanceKm: 10 } }));
  assert.throws(() => getPlanId({ ...input, weeklyKm: NaN }));
  assert.throws(() => getPlanId({ ...input, daysPerWeek: 5.5 }));
});

test('records keep stable week/day IDs, preserve their planned snapshot and survive other goals', () => {
  const storage = memoryStorage();
  storage.setItem('ritmo.preferences.v3', '{"minutes":"29"}');
  const original = record();
  const saved = upsertTrainingRecord(original, storage);
  assert.equal(saved.ok, true);
  assert.equal(saved.record!.id, `${original.planId}:w1:d1`);
  const edited = upsertTrainingRecord(record({ actualKm: 9, notes: 'Registro corregido', planned: { ...planned, distanceKm: 9 } }), storage);
  assert.equal(edited.ok, true);
  assert.equal(edited.records.length, 1);
  assert.equal(edited.record!.planned.distanceKm, 8);
  assert.equal(edited.record!.createdAt, saved.record!.createdAt);
  assert.equal(edited.record!.actualKm, 9);
  upsertTrainingRecord(record({ planId: getPlanId({ ...input, goalSeconds: 6000 }) }), storage);
  upsertTrainingRecord(record({ week: 2 }), storage);
  assert.equal(loadTrainingLog(storage).records.length, 3);
  assert.equal(storage.getItem('ritmo.preferences.v3'), '{"minutes":"29"}');
  original.planned.instruction = 'Texto cambiado después de guardar';
  assert.equal(loadTrainingLog(storage).records.find(item => item.id === saved.record!.id)!.planned.instruction, 'Corre de forma continua.');
  original.planned.instruction = 'Corre de forma continua.';
});

test('completed and skipped values are validated before any storage mutation', () => {
  const storage = memoryStorage();
  assert.equal(upsertTrainingRecord(record(), storage).ok, true);
  const before = [...storage.values];
  const invalid = [
    { actualKm: NaN }, { actualKm: -1 }, { actualSeconds: 0 }, { actualSeconds: Infinity },
    { rpe: 11 }, { rpe: 0 }, { date: '2027-02-29' }, { day: 7 }, { week: 25 },
    { status: 'planned' }, { id: 'different-id' }, { planned: { ...planned, durationSeconds: -1 } },
    { planned: { ...planned, segments: [{ kind: 'run', distanceKm: -1, durationSeconds: 100 }] } },
    { status: 'skipped', actualKm: 8 },
  ];
  for (const fields of invalid) {
    const result = upsertTrainingRecord(record(fields), storage);
    assert.equal(result.ok, false, JSON.stringify(fields));
    assert.ok(result.error);
    assert.deepEqual([...storage.values], before);
  }
  const skipped = upsertTrainingRecord(record({ day: 3, status: 'skipped', actualKm: 0, actualSeconds: 0, rpe: null }), storage);
  assert.equal(skipped.ok, true);
  assert.equal(skipped.record!.actualKm, null);
  assert.equal(skipped.record!.actualSeconds, null);
});

test('malformed and unavailable storage return explicit errors without deleting existing bytes', () => {
  const storage = memoryStorage();
  storage.setItem('ritmo.training-log.v1', '{broken');
  assert.deepEqual(loadTrainingLog(storage).records, []);
  assert.ok(loadTrainingLog(storage).error);
  assert.equal(upsertTrainingRecord(record(), storage).ok, false);
  assert.equal(storage.getItem('ritmo.training-log.v1'), '{broken');
  assert.throws(() => exportTrainingLog(storage));
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(loadTrainingLog(blocked).available, false);
  assert.equal(upsertTrainingRecord(record(), blocked).ok, false);
});

test('write failure reports unsaved records and keeps the previous log', () => {
  const storage = memoryStorage();
  upsertTrainingRecord(record(), storage);
  const previous = exportTrainingLog(storage);
  const blocked = { getItem: storage.getItem, setItem() { throw new Error('quota exceeded'); } };
  const result = upsertTrainingRecord(record({ day: 2 }), blocked);
  assert.equal(result.ok, false);
  assert.match(result.error!, /No se pudo guardar/);
  assert.equal(result.records.length, 1);
  assert.deepEqual(JSON.parse(exportTrainingLog(storage)).records, JSON.parse(previous).records);
  assert.equal(importTrainingLog(previous, blocked).ok, false);
});

test('export and import round-trip complete records and merge without removing another plan', () => {
  const source = memoryStorage(), target = memoryStorage();
  upsertTrainingRecord(record(), source);
  upsertTrainingRecord(record({ day: 3, status: 'skipped', actualKm: null, actualSeconds: null, rpe: null }), source);
  const exported = exportTrainingLog(source);
  const payload = JSON.parse(exported);
  assert.equal(payload.version, 1);
  assert.equal(payload.format, 'ritmo.training-log');
  assert.equal(importTrainingLog(exported, target).ok, true);
  assert.deepEqual(loadTrainingLog(target).records, loadTrainingLog(source).records);
  upsertTrainingRecord(record({ planId: getPlanId({ ...input, goalSeconds: 6000 }) }), target);
  assert.equal(importTrainingLog(exported, target).ok, true);
  assert.equal(loadTrainingLog(target).records.length, 3);
});

test('import rejects the complete batch when one record, duplicate ID or schema is invalid', () => {
  const storage = memoryStorage();
  upsertTrainingRecord(record(), storage);
  const before = [...storage.values];
  const payload = JSON.parse(exportTrainingLog(storage));
  const good = { ...payload.records[0], week: 2, id: `${payload.records[0].planId}:w2:d1` };
  const bad = { ...payload.records[0], rpe: 100 };
  for (const incoming of ['{', JSON.stringify({ version: 2, records: [] }), JSON.stringify({ ...payload, records: [good, bad] }), JSON.stringify({ ...payload, records: [good, good] }), JSON.stringify({ ...payload, records: [{ ...good, planned: null }] })]) {
    assert.equal(importTrainingLog(incoming, storage).ok, false);
    assert.deepEqual([...storage.values], before);
  }
});

test('import keeps newer local edits and accepts newer backup edits with a monotonic update time', () => {
  const storage = memoryStorage();
  upsertTrainingRecord(record(), storage);
  const payload = JSON.parse(exportTrainingLog(storage));
  payload.records[0].notes = 'Una copia más antigua';
  payload.records[0].updatedAt = payload.records[0].createdAt;
  assert.equal(importTrainingLog(JSON.stringify(payload), storage).ok, true);
  assert.notEqual(loadTrainingLog(storage).records[0].notes, 'Una copia más antigua');
  payload.records[0].notes = 'Edición más reciente de otra copia';
  payload.records[0].updatedAt = '2099-01-01T00:00:00.000Z';
  assert.equal(importTrainingLog(JSON.stringify(payload), storage).ok, true);
  assert.equal(loadTrainingLog(storage).records[0].notes, 'Edición más reciente de otra copia');
  assert.equal(upsertTrainingRecord(record({ notes: 'Edición local posterior' }), storage).ok, true);
  assert.equal(loadTrainingLog(storage).error, null);
  const invalidTime = JSON.parse(exportTrainingLog(storage));
  invalidTime.records[0].updatedAt = '2099-02-30T00:00:00.000Z';
  assert.equal(importTrainingLog(JSON.stringify(invalidTime), storage).ok, false);
});

test('snapshots accept actual generated sessions including optional undefined fields', () => {
  const storage = memoryStorage();
  const preparation = createPreparation({ ...input, methodId: 'daniels' });
  const session = preparation.weeks[0].days[0];
  const result = upsertTrainingRecord(record({ day: 0, planned: session, actualKm: session.distanceKm, actualSeconds: session.durationSeconds, rpe: null }), storage);
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.record!.planned)), JSON.parse(JSON.stringify(session)));
  const loaded = loadTrainingLog(storage);
  assert.equal(loaded.error, null);
  assert.equal(loaded.records[0].planned.segments.length, session.segments.length);
});

test('summary includes actual completed volume and descriptive RPE-duration load only', () => {
  const storage = memoryStorage();
  upsertTrainingRecord(record({ actualKm: 8, actualSeconds: 2400, rpe: 5 }), storage);
  upsertTrainingRecord(record({ day: 2, actualKm: 5, actualSeconds: 1800, rpe: null }), storage);
  upsertTrainingRecord(record({ day: 3, status: 'skipped', actualKm: null, actualSeconds: null, rpe: null }), storage);
  const records = loadTrainingLog(storage).records;
  assert.deepEqual(summarizeTrainingLog(records), { completedCount: 2, skippedCount: 1, actualKm: 13, actualSeconds: 4200, rpeLoad: 200, rpeSessionsCount: 1 });
  assert.equal(summarizeTrainingLog(records, getPlanId({ ...input, goalSeconds: 6000 })).completedCount, 0);
});
