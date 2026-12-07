import { METHODS } from '../lib/training/methods.js';

const KEY = 'ritmo.preferences.v3';
const HISTORY_KEY = 'ritmo.history.v1';
const NAVIGATION_KEY = 'ritmo.navigation.v1';
export const defaults = { distance: '21.0975', hours: '1', minutes: '29', seconds: '00', methodId: 'daniels', weeklyKm: '', currentWeeklyKm: '', volumeMode: 'method', volumeLevel: 'default', daysPerWeek: '5', weeks: null, fitnessDistance: '10', fitnessMinutes: '', fitnessSeconds: '00', fitnessDate: '' };

export function readSavedPreferences(saved) {
  const preferences = { ...defaults };
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return preferences;
  for (const key of Object.keys(defaults)) if (typeof saved[key] === 'string' && saved[key].length < 40) preferences[key] = saved[key];
  if (!preferences.hours.trim()) preferences.hours = '0';
  if (!['5', '10', '21.0975', '42.195'].includes(preferences.distance)) preferences.distance = defaults.distance;
  if (!METHODS.some(method => method.id === preferences.methodId)) preferences.methodId = defaults.methodId;
  if (!['method', 'manual'].includes(preferences.volumeMode)) preferences.volumeMode = 'method';
  preferences.daysPerWeek = ['5', '6'].includes(String(saved.daysPerWeek)) ? String(saved.daysPerWeek) : '5';
  return preferences;
}

export function loadPreferences() {
  try { return readSavedPreferences(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('ritmo.preferences.v2') ?? localStorage.getItem('ritmo.preferences.v1') ?? '{}')); }
  catch { return { ...defaults }; }
}

export function savePreferences(preferences) {
  try { localStorage.setItem(KEY, JSON.stringify(preferences)); return true; }
  catch { return false; /* Calculations remain usable without storage. */ }
}

export function loadNavigation() {
  const navigation = { main: 'paces', pace: 'runs', week: '1' };
  try {
    const raw = JSON.parse(localStorage.getItem(NAVIGATION_KEY) ?? '{}');
    if (['paces', 'plan'].includes(raw?.main)) navigation.main = raw.main;
    if (['runs', 'short', 'long'].includes(raw?.pace)) navigation.pace = raw.pace;
    if (Number.isInteger(Number(raw?.week)) && Number(raw.week) >= 1 && Number(raw.week) <= 24) navigation.week = String(raw.week);
  } catch { /* Navigation persistence is optional. */ }
  return navigation;
}
export function saveNavigation(navigation) {
  try { localStorage.setItem(NAVIGATION_KEY, JSON.stringify(navigation)); } catch { /* Navigation remains usable. */ }
}

export function loadHistory() {
  try {
    const rows = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter(row => row && typeof row.id === 'string' && Number.isFinite(row.createdAt) && Number.isFinite(new Date(row.createdAt).getTime()) && row.preferences && row.summary && Number.isFinite(row.summary.goalSeconds) && row.summary.goalSeconds > 0 && Number.isFinite(row.summary.weeklyKm) && row.summary.weeklyKm > 0).slice(0, 20).map(row => ({ ...row, preferences: readSavedPreferences(row.preferences) }));
  } catch { return []; }
}
export function recordHistory(preferences, summary, now = Date.now()) {
  const history = loadHistory();
  const snapshot = readSavedPreferences(preferences);
  if (history[0] && JSON.stringify(history[0].preferences) === JSON.stringify(snapshot)) return history;
  const entry = { id: `${now}-${Math.random().toString(36).slice(2, 7)}`, createdAt: now, preferences: snapshot, summary };
  const next = [entry, ...history].slice(0, 20);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); return next; }
  catch { return history; }
}
