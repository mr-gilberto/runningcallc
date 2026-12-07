// Browser-local activity records. Training settings and generated plans stay independent.
const KEY = 'ritmo.training-log.v1';
const FORMAT = 'ritmo.training-log';
const VERSION = 1;
const MAX_RECORDS = 10000;
const MAX_CHARACTERS = 5000000;
const SESSION_TYPES = ['easy', 'medium', 'long', 'intervals', 'tempo', 'rest', 'cross', 'race'];

/** @typedef {{title: string, type: string, distanceKm: number, durationSeconds: number, [key: string]: any}} PlannedSnapshot */
/** @typedef {{id: string, planId: string, week: number, day: number, date: string, status: 'completed'|'skipped', planned: PlannedSnapshot, actualKm: number|null, actualSeconds: number|null, rpe: number|null, notes: string, createdAt: string, updatedAt: string}} TrainingRecord */

const plainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const fail = message => { throw new Error(message); };
const number = (value, label, min, max, integer = false) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || integer && !Number.isInteger(value)) fail(`${label}: usa un número entre ${min} y ${max}.`);
  return Object.is(value, -0) ? 0 : value;
};
const text = (value, label, max, required = false) => {
  if (typeof value !== 'string' || value.length > max || required && !value.trim()) fail(`${label}: introduce un texto válido de hasta ${max} caracteres.`);
  return value;
};
const message = error => error instanceof Error ? error.message : 'No se pudo guardar el registro.';

function copyJson(value, depth = 0) {
  if (depth > 8) fail('La sesión guardada contiene demasiados niveles.');
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return number(value, 'Dato de la sesión', -1e9, 1e9);
  if (typeof value === 'string') return text(value, 'Texto de la sesión', 5000);
  if (Array.isArray(value)) {
    if (value.length > 128) fail('La sesión guardada contiene demasiados tramos.');
    return value.map(item => copyJson(item, depth + 1));
  }
  if (!plainObject(value) || Object.keys(value).length > 64) fail('La sesión guardada no tiene un formato válido.');
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => [key, copyJson(item, depth + 1)]));
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('Fecha: usa el formato AAAA-MM-DD.');
  const parsed = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail('La fecha del entrenamiento no existe.');
  return value;
}

function timestamp(value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10)) fail('La fecha de modificación del registro no es válida.');
  return new Date(value).toISOString();
}

// Hash only explicit effective inputs, never labels, rounded paces or generated sessions.
export function getPlanId(plan) {
  if (!plainObject(plan)) fail('Faltan los datos que identifican el plan.');
  const seed = {
    version: 2, // Prescription revision: old completions must not mark changed sessions complete.
    distanceKm: number(plan.distanceKm, 'Distancia del plan', 1.5, 42.195),
    goalSeconds: number(plan.goalSeconds, 'Tiempo objetivo', 1, 86400),
    methodId: text(plan.methodId, 'Método del plan', 40, true),
    fitness: plan.fitness === undefined || plan.fitness === null ? null : {
      distanceKm: number(plan.fitness.distanceKm, 'Distancia de la marca', 1.5, 42.195),
      seconds: number(plan.fitness.seconds, 'Tiempo de la marca', 1, 86400),
    },
    weeklyKm: number(plan.weeklyKm, 'Base semanal del plan', 8, 250),
    daysPerWeek: number(plan.daysPerWeek, 'Días del plan', 5, 6, true),
    weeks: number(plan.weeks, 'Semanas del plan', 4, 24, true),
  };
  if (plan.currentWeeklyKm !== undefined) seed.currentWeeklyKm = number(plan.currentWeeklyKm, 'Volumen realmente realizado', 8, 250);
  if (!/^[a-z][a-z0-9-]*$/.test(seed.methodId)) fail('El identificador del método no es válido.');
  const input = JSON.stringify(seed);
  // Four independent 32-bit streams avoid the small identity space of one short hash.
  const hashes = [2166136261, 2246822507, 3266489909, 668265263];
  for (let index = 0; index < input.length; index++) {
    for (let stream = 0; stream < hashes.length; stream++) hashes[stream] = Math.imul(hashes[stream] ^ input.charCodeAt(index), 16777619 + stream * 2) >>> 0;
  }
  return `plan-v1-${hashes.map(hash => hash.toString(16).padStart(8, '0')).join('')}`;
}

/** @returns {TrainingRecord} */
function validateRecord(raw) {
  if (!plainObject(raw)) fail('Cada entrenamiento debe ser un objeto válido.');
  if (typeof raw.planId !== 'string' || !/^plan-v1-[a-f0-9]{32}$/.test(raw.planId)) fail('El entrenamiento no identifica un plan válido.');
  const week = number(raw.week, 'Semana del entrenamiento', 1, 24, true);
  const day = number(raw.day, 'Día del entrenamiento', 0, 6, true);
  const id = `${raw.planId}:w${week}:d${day}`;
  if (raw.id !== undefined && raw.id !== id) fail('El identificador del entrenamiento no coincide con su plan, semana y día.');
  if (!['completed', 'skipped'].includes(raw.status)) fail('El estado debe ser completed o skipped.');
  const date = validDate(raw.date);
  if (!plainObject(raw.planned)) fail('Falta la sesión que estaba programada.');
  const planned = copyJson(raw.planned);
  text(planned.title, 'Título de la sesión programada', 200, true);
  if (!SESSION_TYPES.includes(planned.type)) fail('El tipo de sesión programada no es válido.');
  number(planned.distanceKm, 'Distancia programada', 0, 250);
  number(planned.durationSeconds, 'Duración programada', 0, 86400);
  if (planned.referencePace !== undefined) number(planned.referencePace, 'Ritmo programado', 1, 3600);
  if (planned.segments !== undefined) {
    if (!Array.isArray(planned.segments)) fail('Los tramos programados no tienen un formato válido.');
    for (const segment of planned.segments) {
      if (!plainObject(segment) || !['warmup', 'run', 'recover', 'cooldown', 'cross'].includes(segment.kind)) fail('Un tramo programado no tiene un tipo válido.');
      number(segment.distanceKm, 'Distancia del tramo programado', 0, 250);
      number(segment.durationSeconds, 'Duración del tramo programado', 0, 86400);
      if (segment.referencePace !== undefined) number(segment.referencePace, 'Ritmo del tramo programado', 1, 3600);
    }
  }
  if (planned.repetitions !== undefined) {
    if (!plainObject(planned.repetitions)) fail('Las repeticiones programadas no tienen un formato válido.');
    number(planned.repetitions.count, 'Repeticiones programadas', 1, 128, true);
    number(planned.repetitions.distanceMeters, 'Metros por repetición programada', 1, 50000);
    number(planned.repetitions.referenceWorkSeconds, 'Segundos por repetición programada', 1, 86400);
    number(planned.repetitions.recoverySeconds, 'Recuperación programada', 0, 86400);
  }
  if (JSON.stringify(planned).length > 64000) fail('La sesión programada es demasiado grande.');
  let actualKm = null, actualSeconds = null, rpe = null;
  if (raw.status === 'completed') {
    actualKm = number(raw.actualKm, 'Kilómetros realizados', 0, 250);
    actualSeconds = number(raw.actualSeconds, 'Segundos realizados', 1, 86400);
    if (raw.rpe !== undefined && raw.rpe !== null) rpe = number(raw.rpe, 'Esfuerzo percibido', 1, 10);
  } else if ([raw.actualKm, raw.actualSeconds, raw.rpe].some(value => value !== undefined && value !== null && value !== 0)) {
    fail('Un entrenamiento omitido no puede contener distancia, tiempo ni esfuerzo realizados.');
  }
  const fallback = `${date}T00:00:00.000Z`;
  const createdAt = timestamp(raw.createdAt, fallback);
  const updatedAt = timestamp(raw.updatedAt, createdAt);
  if (Date.parse(updatedAt) < Date.parse(createdAt)) fail('La modificación del entrenamiento es anterior a su creación.');
  return { id, planId: raw.planId, week, day, date, status: raw.status, planned, actualKm, actualSeconds, rpe, notes: text(raw.notes ?? '', 'Notas', 2000), createdAt, updatedAt };
}

function envelope(records) {
  return { format: FORMAT, version: VERSION, records };
}

function parseLog(input) {
  if (typeof input !== 'string' || input.length > MAX_CHARACTERS) fail('El archivo del registro no es válido o supera el tamaño permitido.');
  let parsed;
  try { parsed = JSON.parse(input); } catch { fail('El registro no contiene JSON válido.'); }
  if (!plainObject(parsed) || parsed.format !== FORMAT || parsed.version !== VERSION || !Array.isArray(parsed.records)) fail('El archivo no corresponde a un registro de entrenamientos compatible.');
  if (parsed.records.length > MAX_RECORDS) fail('El registro supera los 10000 entrenamientos permitidos. Exporta una copia antes de continuar.');
  const records = parsed.records.map(validateRecord);
  if (new Set(records.map(record => record.id)).size !== records.length) fail('El archivo contiene entrenamientos con identificadores duplicados.');
  return records;
}

function sortRecords(records) {
  return records.sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
}

function resolveStorage(storage) {
  const resolved = storage === undefined ? globalThis.localStorage : storage;
  if (!resolved || typeof resolved.getItem !== 'function') fail('Este navegador no permite leer el registro local.');
  return resolved;
}

/** @param {any} [storage] @returns {{records: TrainingRecord[], error: string|null, available: boolean}} */
export function loadTrainingLog(storage) {
  let resolved, value;
  try {
    resolved = resolveStorage(storage);
    value = resolved.getItem(KEY);
  } catch { return { records: [], error: 'No se pudo leer el registro local. Los entrenamientos guardados no se han modificado.', available: false }; }
  try { return { records: value === null ? [] : sortRecords(parseLog(value)), error: null, available: true }; }
  catch (error) { return { records: [], error: `${message(error)} Los datos guardados no se han modificado.`, available: true }; }
}

function writeRecords(records, storage) {
  if (records.length > MAX_RECORDS) fail('El registro supera los 10000 entrenamientos permitidos. No se ha eliminado ninguno.');
  const serialized = JSON.stringify(envelope(sortRecords(records)));
  if (serialized.length > MAX_CHARACTERS) fail('El registro supera el tamaño permitido. No se ha eliminado ningún entrenamiento.');
  const resolved = resolveStorage(storage);
  if (typeof resolved.setItem !== 'function') fail('Este navegador no permite guardar el registro local.');
  try { resolved.setItem(KEY, serialized); }
  catch { fail('No se pudo guardar el registro local. Puede faltar espacio o estar bloqueado el almacenamiento.'); }
  return records;
}

/** @param {any} record @param {any} [storage] @returns {{ok: boolean, error: string|null, record?: TrainingRecord, records: TrainingRecord[]}} */
export function upsertTrainingRecord(record, storage) {
  const previous = loadTrainingLog(storage);
  if (previous.error) return { ok: false, error: previous.error, records: previous.records };
  try {
    const validated = validateRecord(record);
    const existing = previous.records.find(item => item.id === validated.id);
    const now = new Date(Math.max(Date.now(), Date.parse(existing?.updatedAt ?? '1970-01-01T00:00:00.000Z'))).toISOString();
    const saved = { ...validated, planned: existing?.planned ?? validated.planned, createdAt: existing?.createdAt ?? now, updatedAt: now };
    const records = previous.records.filter(item => item.id !== saved.id).concat(saved);
    return { ok: true, error: null, record: saved, records: writeRecords(records, storage) };
  } catch (error) { return { ok: false, error: message(error), records: previous.records }; }
}

/** @param {any} [storage] */
export function exportTrainingLog(storage) {
  const loaded = loadTrainingLog(storage);
  if (loaded.error) fail(loaded.error);
  return JSON.stringify({ ...envelope(loaded.records), exportedAt: new Date().toISOString() }, null, 2);
}

/** @param {string} input @param {any} [storage] @returns {{ok: boolean, error: string|null, imported?: number, records: TrainingRecord[]}} */
export function importTrainingLog(input, storage) {
  const previous = loadTrainingLog(storage);
  if (previous.error) return { ok: false, error: previous.error, records: previous.records };
  try {
    const imported = parseLog(input);
    const merged = new Map(previous.records.map(record => [record.id, record]));
    for (const record of imported) {
      const existing = merged.get(record.id);
      if (!existing || Date.parse(record.updatedAt) > Date.parse(existing.updatedAt)) merged.set(record.id, record);
    }
    return { ok: true, error: null, imported: imported.length, records: writeRecords([...merged.values()], storage) };
  } catch (error) { return { ok: false, error: message(error), records: previous.records }; }
}

export function summarizeTrainingLog(records, planId) {
  const selected = records.filter(record => planId === undefined || record.planId === planId);
  const completed = selected.filter(record => record.status === 'completed');
  const withRpe = completed.filter(record => record.rpe !== null);
  return {
    completedCount: completed.length,
    skippedCount: selected.length - completed.length,
    actualKm: completed.reduce((total, record) => total + record.actualKm, 0),
    actualSeconds: completed.reduce((total, record) => total + record.actualSeconds, 0),
    rpeLoad: withRpe.reduce((total, record) => total + record.actualSeconds / 60 * record.rpe, 0),
    rpeSessionsCount: withRpe.length,
  };
}
