import { formatClock, formatPace } from '../lib/training/format.js';

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const SESSION_TYPES = ['easy', 'medium', 'long', 'intervals', 'tempo', 'rest', 'cross', 'race'];
const SEGMENT_TYPES = ['warmup', 'run', 'recover', 'cooldown', 'cross'];
const DAY_MS = 86400000;
const encoder = new TextEncoder();

function finite(value, label, min = 0, max = 86400) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`${label} no tiene un valor válido.`);
  return value;
}

function sessionsFrom(plan) {
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.weeks) || !plan.weeks.length || plan.weeks.length > 24) throw new Error('Falta una preparación válida para exportar.');
  if (typeof plan.planId !== 'string' || !/^[a-zA-Z0-9_.:-]{1,200}$/.test(plan.planId)) throw new Error('Añade el identificador estable del plan antes de exportar.');
  const rows = [];
  const ids = new Set();
  for (const week of plan.weeks) {
    if (!Number.isInteger(week.number) || week.number < 1 || week.number > 24 || !Array.isArray(week.days) || week.days.length > 7) throw new Error('La semana exportada no tiene un formato válido.');
    for (const session of week.days) {
      if (!session || !Number.isInteger(session.weekday) || session.weekday < 0 || session.weekday > 6 || !SESSION_TYPES.includes(session.type) || typeof session.title !== 'string' || !session.title.trim() || session.title.length > 500) throw new Error('La sesión exportada no tiene un formato válido.');
      finite(session.distanceKm, 'Distancia de la sesión', 0, 250);
      finite(session.durationSeconds, 'Duración de la sesión');
      if (session.referencePace !== undefined) finite(session.referencePace, 'Ritmo de la sesión', 1, 3600);
      const key = `${week.number}-${session.weekday}`;
      if (ids.has(key)) throw new Error('El plan contiene más de una sesión para la misma semana y día.');
      ids.add(key);
      if (!Array.isArray(session.segments) || session.segments.length > 128) throw new Error('Los tramos de la sesión no son válidos.');
      for (const segment of session.segments) {
        if (!segment || !SEGMENT_TYPES.includes(segment.kind) || typeof segment.label !== 'string' || segment.label.length > 500) throw new Error('Un tramo de la sesión no tiene un formato válido.');
        finite(segment.distanceKm, 'Distancia del tramo', 0, 250);
        finite(segment.durationSeconds, 'Duración del tramo');
        if (segment.referencePace !== undefined) finite(segment.referencePace, 'Ritmo del tramo', 1, 3600);
      }
      if (session.repetitions) {
        finite(session.repetitions.count, 'Repeticiones', 1, 128);
        if (!Number.isInteger(session.repetitions.count)) throw new Error('El número de repeticiones debe ser entero.');
        finite(session.repetitions.distanceMeters, 'Metros por repetición', 1, 50000);
        finite(session.repetitions.referenceWorkSeconds, 'Tiempo por repetición', 1);
        finite(session.repetitions.recoverySeconds, 'Recuperación entre repeticiones');
      }
      rows.push({ week: week.number, session });
    }
  }
  return rows.sort((a, b) => a.week - b.week || a.session.weekday - b.session.weekday);
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return String(value);
  let content = String(value);
  // Quoting alone does not disable spreadsheet formulas, including whitespace-prefixed ones.
  if (/^[\t\r\n]/.test(content) || /^[\s\u0000-\u001f]*[=+\-@]/.test(content)) content = `'${content}`;
  return `"${content.replace(/"/g, '""')}"`;
}

export function planCsv(plan) {
  const sessions = sessionsFrom(plan);
  const rows = [[
    'Plan ID', 'Semana', 'Día (lunes=0)', 'Día', 'Sesión', 'Tipo de sesión',
    'Total sesión (km; solo primera fila)', 'Total sesión (s; solo primera fila)',
    'Tipo de segmento', 'Segmento', 'Distancia segmento (km)', 'Duración segmento (s)',
    'Duración segmento (m:ss o h:mm:ss)', 'Ritmo referencia (s/km)', 'Ritmo referencia (min:seg/km)',
    'Repeticiones', 'Distancia por repetición (m)', 'Tiempo por repetición (s)',
    'Recuperación entre repeticiones (s)', 'Instrucciones',
  ]];
  for (const { week, session } of sessions) {
    const segments = session.segments.length ? session.segments : [null];
    segments.forEach((segment, index) => {
      const rep = index === 0 ? session.repetitions : null;
      rows.push([
        plan.planId, week, session.weekday, DAYS[session.weekday], session.title, session.type,
        index === 0 ? session.distanceKm : null, index === 0 ? session.durationSeconds : null,
        segment?.kind ?? 'rest', segment?.label ?? 'Descanso', segment?.distanceKm ?? 0,
        segment?.durationSeconds ?? 0, formatClock(segment?.durationSeconds ?? 0),
        segment?.referencePace, segment?.referencePace === undefined ? null : formatPace(segment.referencePace),
        rep?.count, rep?.distanceMeters, rep?.referenceWorkSeconds, rep?.recoverySeconds,
        session.instruction ?? '',
      ]);
    });
  }
  return `\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

function mondayTimestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Elige explícitamente el primer lunes en formato AAAA-MM-DD.');
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) throw new Error('La fecha de inicio no existe.');
  if (new Date(time).getUTCDay() !== 1) throw new Error('La primera semana debe empezar en lunes.');
  return time;
}

function icsText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function foldLine(line) {
  const lines = [];
  let current = '', length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) {
      lines.push(current);
      current = ' ';
      length = 1;
    }
    current += character;
    length += bytes;
  }
  lines.push(current);
  return lines;
}

// Exported events start at floating 09:00: the calendar's local time, without a TZID.
// Only the explicitly supplied Monday determines scheduled dates; CSV remains relative.
export function planIcs(plan, startMondayISO) {
  const sessions = sessionsFrom(plan);
  const start = mondayTimestamp(startMondayISO);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ritmo//Preparacion de carrera//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ritmo - Preparación', 'X-WR-CALDESC:Sesiones a las 09:00 en la hora local del calendario.'];
  for (const { week, session } of sessions) {
    if (session.type === 'rest') continue;
    const seconds = Math.round(session.durationSeconds);
    if (seconds < 1) throw new Error('Una sesión del calendario debe durar al menos un segundo.');
    const date = new Date(start + ((week - 1) * 7 + session.weekday) * DAY_MS).toISOString().slice(0, 10).replace(/-/g, '');
    const details = [
      'Inicio a las 09:00, hora local de tu calendario.',
      `Semana ${week} · ${DAYS[session.weekday]}`,
      session.instruction ?? '',
      `Total: ${session.distanceKm} km · ${formatClock(session.durationSeconds)} (h:mm:ss si supera una hora).`,
      ...session.segments.map(segment => `${segment.label}: ${segment.distanceKm} km · ${formatClock(segment.durationSeconds)}${segment.referencePace === undefined ? '' : ` · ${formatPace(segment.referencePace)}`}`),
    ].join('\n');
    lines.push(
      'BEGIN:VEVENT', `UID:${plan.planId}-w${week}-d${session.weekday}@runningcallc`,
      `DTSTAMP:${stamp}`, `DTSTART:${date}T090000`, `DURATION:PT${seconds}S`,
      `SUMMARY:${icsText(`Semana ${week} · ${session.title}`)}`, `DESCRIPTION:${icsText(details)}`,
      'TRANSP:OPAQUE', 'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.flatMap(foldLine).join('\r\n')}\r\n`;
}

export function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL.createObjectURL !== 'function') throw new Error('La descarga requiere un navegador compatible.');
  if (typeof filename !== 'string' || !filename.trim() || /[\r\n/\\]/.test(filename) || typeof content !== 'string') throw new Error('El nombre o contenido del archivo no es válido.');
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    try { anchor.click(); } finally { anchor.remove(); }
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
