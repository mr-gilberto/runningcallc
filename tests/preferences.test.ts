import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPreferences, savePreferences, loadHistory, recordHistory, loadNavigation, saveNavigation } from '../assets/preferences.js';

function withStorage(run: (data: Map<string, string>) => void) {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) } });
  try { run(data); } finally { if (old) Object.defineProperty(globalThis, 'localStorage', old); else Reflect.deleteProperty(globalThis, 'localStorage'); }
}

test('last preferences and chosen week survive reload with legacy volume migrated to automatic', () => withStorage(data => {
  data.set('ritmo.preferences.v2', JSON.stringify({ hours: '', minutes: '50', distance: '10', weeklyKm: '42', methodId: 'higdon' }));
  const legacy = loadPreferences();
  assert.equal(legacy.volumeMode, 'method');
  assert.equal(legacy.weeklyKm, '42');
  assert.equal(legacy.hours, '0');
  const current = { ...legacy, daysPerWeek: '6', volumeMode: 'manual' };
  assert.equal(savePreferences(current), true);
  assert.deepEqual(loadPreferences(), current);
  saveNavigation({ main: 'plan', pace: 'long', week: '9' });
  assert.deepEqual(loadNavigation(), { main: 'plan', pace: 'long', week: '9' });
  saveNavigation({ main: 'paces', pace: 'tempo', week: '4' });
  assert.deepEqual(loadNavigation(), { main: 'paces', pace: 'tempo', week: '4' });
}));

test('history keeps 20 recoverable snapshots and skips consecutive duplicates', () => withStorage(() => {
  const preferences = loadPreferences();
  const summary = { goalSeconds: 5340, weeklyKm: 48 };
  for (let i = 0; i < 25; i++) recordHistory({ ...preferences, minutes: String(i) }, { ...summary, goalSeconds: 3600 + i * 60 }, 1000 + i);
  const history = loadHistory();
  assert.equal(history.length, 20);
  assert.equal(history[0].preferences.minutes, '24');
  assert.equal(history.at(-1)!.preferences.minutes, '5');
  recordHistory(history[0].preferences, history[0].summary, 5000);
  assert.equal(loadHistory()[0].createdAt, 1024);
  savePreferences(history[3].preferences);
  assert.deepEqual(loadPreferences(), history[3].preferences);
}));

test('malformed stored data does not prevent loading usable defaults', () => withStorage(data => {
  data.set('ritmo.preferences.v3', '{');
  data.set('ritmo.history.v1', JSON.stringify([{ id: 'broken', createdAt: 1e100, preferences: {}, summary: { goalSeconds: 1, weeklyKm: 1 } }]));
  data.set('ritmo.navigation.v1', JSON.stringify({ main: 'unknown', pace: 'no', week: '999' }));
  assert.equal(loadPreferences().daysPerWeek, '5');
  assert.deepEqual(loadHistory(), []);
  assert.deepEqual(loadNavigation(), { main: 'paces', pace: 'runs', week: '1' });
}));
