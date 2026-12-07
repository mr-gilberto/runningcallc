import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, importBackup } from '../assets/backup.js';
import { defaults } from '../assets/preferences.js';

function memory() {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } } as Storage;
  return { data, storage };
}

test('backup round-trips training, predictor and navigation without sharing another app storage', () => {
  const first = memory();
  first.storage.setItem('ritmo.preferences.v3', JSON.stringify({ ...defaults, currentWeeklyKm: '40', fitnessSeconds: '' }));
  first.storage.setItem('ritmo.predictor.v3', JSON.stringify({ distance: '5', minutes: '25', weeklyKm: '40', model: 'auto' }));
  first.storage.setItem('ritmo.tool.v1', 'predictor');
  first.storage.setItem('ritmo.navigation.v1', JSON.stringify({ main: 'paces', pace: 'tempo', week: '4' }));
  first.storage.setItem('another-app-secret', 'excluded');
  const text = exportBackup(first.storage);
  assert.doesNotMatch(text, /another-app-secret|excluded/);
  const second = memory(); importBackup(text, second.storage);
  assert.equal(JSON.parse(second.storage.getItem('ritmo.preferences.v3')!).currentWeeklyKm, '40');
  assert.equal(JSON.parse(second.storage.getItem('ritmo.predictor.v3')!).minutes, '25');
  assert.equal(second.storage.getItem('ritmo.tool.v1'), 'predictor');
  assert.equal(JSON.parse(second.storage.getItem('ritmo.navigation.v1')!).pace, 'tempo');
});

test('a malformed category rejects the full restore without partially replacing valid settings', () => {
  const { data, storage } = memory(); storage.setItem('ritmo.preferences.v3', JSON.stringify(defaults));
  const before = [...data];
  const bad = JSON.stringify({ format: 'ritmo.backup', version: 1, data: { 'ritmo.preferences.v3': { ...defaults, minutes: '10' }, 'ritmo.training-log.v1': { records: [{ invalid: true }] } } });
  assert.throws(() => importBackup(bad, storage));
  assert.deepEqual([...data], before);
  assert.throws(() => importBackup('{bad', storage));
  assert.throws(() => importBackup(JSON.stringify({ format: 'ritmo.backup', version: 999, data: {} }), storage));
  assert.throws(() => importBackup(JSON.stringify({ format: 'ritmo.backup', version: 1, data: { 'ritmo.history.v1': [{ id: 'bad-date', createdAt: 1e100, preferences: defaults, summary: { goalSeconds: 3000, weeklyKm: 40 } }] } }), storage), /historial/);
  assert.deepEqual([...data], before);
});

test('write failure rolls back preceding keys and never touches unrelated storage', () => {
  const { data, storage } = memory();
  storage.setItem('ritmo.preferences.v3', JSON.stringify(defaults));
  storage.setItem('unrelated', 'keep');
  const set = storage.setItem.bind(storage); let failed = false;
  storage.setItem = (key, value) => { if (key === 'ritmo.tool.v1' && !failed) { failed = true; throw new Error('quota'); } set(key, value); };
  assert.throws(() => importBackup(JSON.stringify({ format: 'ritmo.backup', version: 1, data: { 'ritmo.preferences.v3': { ...defaults, minutes: '10' }, 'ritmo.tool.v1': 'predictor' } }), storage), /conservaron/);
  assert.equal(JSON.parse(data.get('ritmo.preferences.v3')!).minutes, defaults.minutes);
  assert.equal(data.get('unrelated'), 'keep');
  assert.equal(data.has('ritmo.tool.v1'), false);
});
