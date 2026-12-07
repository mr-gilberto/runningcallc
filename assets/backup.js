import { readSavedPreferences } from './preferences.js';
import { readPredictorState } from './predictor.js';
import { exportTrainingLog, importTrainingLog } from './training-log.js';

const FORMAT = 'ritmo.backup';
const KEYS = ['ritmo.preferences.v3', 'ritmo.navigation.v1', 'ritmo.history.v1', 'ritmo.tool.v1', 'ritmo.predictor.v3', 'ritmo.training-log.v1', 'ritmo.field-tests.v1'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function exportBackup(storage = globalThis.localStorage) {
  if (!storage) throw new Error('No se puede leer el almacenamiento del navegador.');
  const data = {};
  for (const key of KEYS) {
    const value = storage.getItem(key);
    if (value !== null) data[key] = key === 'ritmo.tool.v1' ? value : JSON.parse(value);
  }
  data['ritmo.training-log.v1'] = JSON.parse(exportTrainingLog(storage));
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function importBackup(text, storage = globalThis.localStorage) {
  if (typeof text !== 'string' || text.length > 8000000) throw new Error('El respaldo no es válido o supera 8 MB.');
  let envelope;
  try { envelope = JSON.parse(text); } catch { throw new Error('El archivo no contiene JSON válido.'); }
  if (!object(envelope) || envelope.format !== FORMAT || envelope.version !== 1 || !object(envelope.data)) throw new Error('El archivo no es un respaldo compatible de Ritmo.');
  const incoming = envelope.data;
  if (Object.keys(incoming).some(key => !KEYS.includes(key))) throw new Error('El respaldo contiene categorías desconocidas.');
  const staged = new Map(KEYS.map(key => [key, storage.getItem(key)]));
  const memory = { getItem: key => staged.get(key) ?? null, setItem: (key, value) => staged.set(key, value) };
  for (const [key, value] of Object.entries(incoming)) {
    if (key === 'ritmo.training-log.v1') {
      const result = importTrainingLog(JSON.stringify(value), memory);
      if (!result.ok) throw new Error(result.error);
    } else if (key === 'ritmo.preferences.v3') {
      if (!object(value)) throw new Error('Los ajustes del respaldo no son válidos.');
      memory.setItem(key, JSON.stringify(readSavedPreferences(value)));
    } else if (key === 'ritmo.predictor.v3') {
      if (!object(value)) throw new Error('Los datos del predictor no son válidos.');
      memory.setItem(key, JSON.stringify(readPredictorState(value)));
    } else if (key === 'ritmo.history.v1') {
      if (!Array.isArray(value) || value.length > 20 || value.some(row => !object(row) || typeof row.id !== 'string' || !Number.isFinite(row.createdAt) || !Number.isFinite(new Date(row.createdAt).getTime()) || !object(row.preferences) || !object(row.summary) || !Number.isFinite(row.summary.goalSeconds) || row.summary.goalSeconds <= 0 || !Number.isFinite(row.summary.weeklyKm) || row.summary.weeklyKm <= 0)) throw new Error('El historial del respaldo no es válido.');
      memory.setItem(key, JSON.stringify(value.map(row => ({ ...row, preferences: readSavedPreferences(row.preferences) }))));
    } else if (key === 'ritmo.tool.v1') {
      if (!['training', 'predictor', 'progress'].includes(value)) throw new Error('La vista guardada no es válida.');
      memory.setItem(key, value);
    } else if (key === 'ritmo.navigation.v1') {
      if (!object(value) || !['paces', 'plan'].includes(value.main) || !['runs', 'short', 'long', 'tempo'].includes(value.pace) || !Number.isInteger(Number(value.week)) || Number(value.week) < 1 || Number(value.week) > 24) throw new Error('La navegación guardada no es válida.');
      memory.setItem(key, JSON.stringify(value));
    } else {
      if (!object(value) || Object.entries(value).some(([name, item]) => !['cooperMeters', 'cs400', 'cs800', 'cs5000', 'courseDistance'].includes(name) || typeof item !== 'string' || item.length > 20)) throw new Error('Los datos de tests de campo no son válidos.');
      memory.setItem(key, JSON.stringify(value));
    }
  }
  const previous = new Map(KEYS.map(key => [key, storage.getItem(key)]));
  const changed = [];
  try {
    for (const [key, value] of staged) if (value !== null && value !== previous.get(key)) {
      storage.setItem(key, value); changed.push(key);
    }
  } catch {
    let recovered = true;
    for (const key of changed.reverse()) {
      try { const old = previous.get(key); if (old === null) storage.removeItem(key); else storage.setItem(key, old); }
      catch { recovered = false; }
    }
    throw new Error(recovered ? 'No hubo espacio o permiso para importar. Se conservaron los datos anteriores.' : 'El navegador bloqueó la importación y su recuperación. Conserva el archivo y revisa el almacenamiento antes de continuar.');
  }
  return { restoredKeys: changed.length };
}
