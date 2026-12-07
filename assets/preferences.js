import { METHODS } from '../lib/training/methods.js';

const KEY = 'ritmo.preferences.v2';
export const defaults = { distance: '21.0975', hours: '1', minutes: '29', seconds: '00', methodId: 'daniels', weeklyKm: '35', weeks: null, fitnessDistance: '10', fitnessMinutes: '', fitnessSeconds: '00' };

export function loadPreferences() {
  const preferences = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('ritmo.preferences.v1') ?? '{}');
    if (!saved || typeof saved !== 'object') return preferences;
    for (const key of Object.keys(defaults)) if (typeof saved[key] === 'string' && saved[key].length < 40) preferences[key] = saved[key];
    if (!preferences.hours.trim()) preferences.hours = '0';
    if (!['5', '10', '21.0975', '42.195'].includes(preferences.distance)) preferences.distance = defaults.distance;
    if (!METHODS.some(method => method.id === preferences.methodId)) preferences.methodId = defaults.methodId;
  } catch { /* Storage is optional; calculations remain local and usable. */ }
  return preferences;
}

export function savePreferences(preferences) {
  try { localStorage.setItem(KEY, JSON.stringify(preferences)); } catch { /* Storage is optional. */ }
}
