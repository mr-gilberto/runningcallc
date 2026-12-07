import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planCsv, planIcs, downloadText } from '../assets/plan-export.js';
import { getPlanId } from '../assets/training-log.js';
import { createPreparation } from '../lib/training/preparation.js';

const input = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', weeklyKm: 48, daysPerWeek: 5, weeks: 12 };
const prepared = () => ({ ...createPreparation({ ...input, methodId: 'daniels' }), planId: getPlanId(input) });
const unfolded = (ics: string) => ics.replace(/\r\n[ \t]/g, '');
const eventBlocks = (ics: string) => unfolded(ics).match(/BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT/g) ?? [];

// Small RFC4180 reader for checking fields rather than comparing the exporter to itself.
function parseCsv(content: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const source = content.replace(/^\uFEFF/, '');
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (character === '"') {
      if (quoted && source[index + 1] === '"') { cell += '"'; index++; }
      else quoted = !quoted;
    } else if (character === ',' && !quoted) { row.push(cell); cell = ''; }
    else if (character === '\r' && source[index + 1] === '\n' && !quoted) {
      row.push(cell); rows.push(row); row = []; cell = ''; index++;
    } else cell += character;
  }
  assert.equal(quoted, false);
  return rows;
}

test('CSV retains every session and segment with explicit units and non-duplicated session totals', () => {
  const plan = prepared();
  const rows = parseCsv(planCsv(plan));
  const header = rows.shift()!;
  const index = (label: string) => header.indexOf(label);
  assert.ok(index('Duración segmento (s)') >= 0);
  assert.ok(index('Ritmo referencia (s/km)') >= 0);
  assert.ok(index('Tiempo por repetición (s)') >= 0);
  const sessions = plan.weeks.flatMap(week => week.days);
  assert.equal(rows.length, sessions.reduce((sum, session) => sum + Math.max(1, session.segments.length), 0));
  assert.equal(rows.filter(row => row[index('Total sesión (s; solo primera fila)')] !== '').length, sessions.length);
  const exportedKm = rows.reduce((sum, row) => sum + Number(row[index('Total sesión (km; solo primera fila)')]), 0);
  const exportedSeconds = rows.reduce((sum, row) => sum + Number(row[index('Total sesión (s; solo primera fila)')]), 0);
  assert.ok(Math.abs(exportedKm - plan.totalKm) < 0.00001);
  assert.ok(Math.abs(exportedSeconds - plan.totalSeconds) < 0.00001);
  const recovery = rows.find(row => row[index('Tipo de segmento')] === 'recover')!;
  assert.ok(Number(recovery[index('Duración segmento (s)')]) > 0);
  assert.ok(Number(recovery[index('Distancia segmento (km)')]) > 0);
  assert.equal(planCsv(plan).includes('DTSTART'), false);
});

test('CSV escapes commas, quotes and embedded line endings without enabling spreadsheet formulas', () => {
  const plan = prepared();
  const session = plan.weeks[0].days[0];
  session.title = 'Series, "con calma"\r\ny control';
  session.instruction = '  =HYPERLINK("bad")';
  session.segments[0].label = '+SUM(1,2)';
  const rows = parseCsv(planCsv(plan));
  const headers = rows.shift()!;
  assert.equal(rows[0][headers.indexOf('Sesión')], session.title);
  assert.equal(rows[0][headers.indexOf('Instrucciones')], `'${session.instruction}`);
  assert.equal(rows[0][headers.indexOf('Segmento')], `'${session.segments[0].label}`);
  for (const dangerous of ['=1+1', '-1+1', '@SUM(1,2)', '\t=1+1', '\r\n=1+1']) {
    session.title = dangerous;
    assert.equal(parseCsv(planCsv(plan))[1][headers.indexOf('Sesión')], `'${dangerous}`);
  }
});

test('calendar requires a real explicit Monday and never silently chooses the current date', () => {
  const plan = prepared();
  for (const date of [undefined, '', '2026/12/07', '2027-02-29', '2026-12-08']) assert.throws(() => planIcs(plan, date));
  assert.match(unfolded(planIcs(plan, '2026-12-28')), /DTSTART:20261228T090000\r\n/);
});

test('calendar crosses the year and leap day using relative week/day indices', () => {
  const plan = prepared();
  const yearEvents = eventBlocks(planIcs(plan, '2026-12-28'));
  assert.ok(yearEvents.some(event => event.includes('-w1-d5@runningcallc') && event.includes('DTSTART:20270102T090000')));
  assert.ok(yearEvents.some(event => event.includes('-w2-d0@runningcallc') && event.includes('DTSTART:20270104T090000')));
  const leapEvents = eventBlocks(planIcs(plan, '2024-02-26'));
  assert.ok(leapEvents.some(event => event.includes('-w1-d3@runningcallc') && event.includes('DTSTART:20240229T090000')));
  assert.ok(leapEvents.some(event => event.includes('-w1-d5@runningcallc') && event.includes('DTSTART:20240302T090000')));
});

test('calendar contains one event per running day, no rest events and full session durations', () => {
  const plan = prepared();
  const events = eventBlocks(planIcs(plan, '2026-12-07'));
  const sessions = plan.weeks.flatMap(week => week.days.filter(day => day.type !== 'rest').map(session => ({ week: week.number, session })));
  assert.equal(events.length, sessions.length);
  assert.equal(events.length, 12 * 5);
  for (const { week, session } of sessions) {
    const event = events.find(value => value.includes(`UID:${plan.planId}-w${week}-d${session.weekday}@runningcallc`))!;
    assert.ok(event);
    assert.ok(event.includes(`DURATION:PT${Math.round(session.durationSeconds)}S`));
    assert.ok(event.includes('DTSTART:') && !/DTSTART:[^\r\n]+Z/.test(event));
  }
  assert.ok(events[0]!.includes('Calienta suave'));
  assert.ok(events[0]!.includes('Recupera trotando'));
  assert.ok(events[0]!.includes('Termina suave'));
});

test('calendar IDs remain stable when the export Monday changes and separate plan variants', () => {
  const plan = prepared();
  const ids = (date: string) => eventBlocks(planIcs(plan, date)).map(event => event.match(/^UID:(.+)$/m)![1]);
  assert.deepEqual(ids('2026-12-07'), ids('2027-01-04'));
  const changed = { ...plan, planId: getPlanId({ ...input, goalSeconds: 5400 }) };
  assert.notEqual(eventBlocks(planIcs(changed, '2026-12-07'))[0]!.match(/^UID:(.+)$/m)![1], ids('2026-12-07')[0]);
});

test('calendar text escapes injection and folds Unicode at a maximum of 75 UTF-8 octets', () => {
  const plan = prepared();
  plan.weeks[0].days[0].title = 'Montaña; "calma", \\ y 🏃🏽‍♀️'.repeat(10);
  plan.weeks[0].days[0].instruction = 'Línea uno\r\nBEGIN:VEVENT\r\nSUMMARY:inyectado\nFinal, suave; sin prisas\\';
  const content = planIcs(plan, '2026-12-07');
  for (const line of content.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, line);
  assert.equal(eventBlocks(content).length, 60);
  const event = eventBlocks(content)[0]!;
  assert.ok(event.includes('Montaña\\; "calma"\\, \\\\ y 🏃🏽‍♀️'));
  assert.ok(event.includes('Línea uno\\nBEGIN:VEVENT\\nSUMMARY:inyectado\\nFinal\\, suave\\; sin prisas\\\\'));
  assert.equal(content.replace(/\r\n/g, '').includes('\n'), false);
});

test('export rejects absent identity, duplicate session IDs and malformed segment values', () => {
  const plan = prepared();
  assert.throws(() => planCsv({ ...plan, planId: undefined }));
  assert.throws(() => planIcs({ ...plan, planId: 'bad\r\nBEGIN:VEVENT' }, '2026-12-07'));
  const duplicate = { ...plan, weeks: [plan.weeks[0], plan.weeks[0]] };
  assert.throws(() => planIcs(duplicate, '2026-12-07'), /misma semana/);
  plan.weeks[0].days[0].segments[0].durationSeconds = NaN;
  assert.throws(() => planCsv(plan), /Duración del tramo/);
});

test('download helper fails explicitly outside the browser without attempting a file operation', () => {
  assert.throws(() => downloadText('plan.csv', 'content', 'text/csv;charset=utf-8'), /navegador/);
});
