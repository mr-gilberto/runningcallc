'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Bike, CalendarDays, Check, ChevronDown, Clock3, Footprints, Info, Moon, Repeat2, SlidersHorizontal, Target, Zap } from 'lucide-react';
import { METHODS, getMethod } from '../lib/training/methods.ts';
import { createPlan } from '../lib/training/planner.ts';
import { formatClock, formatDate, formatDuration, formatKm, formatPace, formatPaceRange, todayInMexico } from '../lib/training/format.ts';
import type { MethodId, PaceRange, PlanInput, TrainingSession } from '../lib/training/types.ts';

type Preferences = {
  distance: string; hours: string; minutes: string; seconds: string; methodId: MethodId;
  startDate: string; weeklyKm: string; blockOffset: number;
  fitnessDistance: string; fitnessMinutes: string; fitnessSeconds: string;
};

const INITIAL: Preferences = {
  distance: '21.0975', hours: '1', minutes: '29', seconds: '00', methodId: 'daniels',
  startDate: '2026-12-07', weeklyKm: '35', blockOffset: 0,
  fitnessDistance: '10', fitnessMinutes: '', fitnessSeconds: '00',
};
const STORAGE_KEY = 'ritmo.preferences.v1';
const DISTANCES = [{ value: '5', label: '5 km' }, { value: '10', label: '10 km' }, { value: '21.0975', label: 'Medio maratón' }, { value: '42.195', label: 'Maratón' }];
const WEEK_SCHEDULE = [
  { day: 'Lunes', short: 'Lun', session: 'Series', type: 'quality' },
  { day: 'Martes', short: 'Mar', session: 'Medio', type: 'medium' },
  { day: 'Miércoles', short: 'Mié', session: 'Descanso', type: 'rest' },
  { day: 'Jueves', short: 'Jue', session: 'Series', type: 'quality' },
  { day: 'Viernes', short: 'Vie', session: 'Medio', type: 'medium' },
  { day: 'Sábado', short: 'Sáb', session: 'Largo', type: 'long' },
  { day: 'Domingo', short: 'Dom', session: 'Descanso', type: 'rest' },
];
const weekday = (date: string) => new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)).replace('.', '');

function readNumber(value: string, label: string, min: number, max: number, integer = true): number {
  const number = Number(value);
  if (!value.trim() || !Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) throw new Error(`${label}: introduce un valor entre ${min} y ${max}.`);
  return number;
}

function exactDuration(value: number): string {
  const seconds = Math.round(value);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (seconds < 60) return `${seconds} s`;
  return remainder ? `${minutes} min ${String(remainder).padStart(2, '0')} s` : `${minutes} min`;
}
function exactRange(value: PaceRange): string {
  return Math.round(value.fast) === Math.round(value.slow) ? exactDuration(value.fast) : `${exactDuration(value.fast)} – ${exactDuration(value.slow)}`;
}
function shortDistance(meters: number): string { return meters >= 1000 ? `${formatKm(meters / 1000)} km` : `${Math.round(meters)} m`; }

function readSaved(value: unknown): Partial<Preferences> {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const saved: Partial<Preferences> = {};
  const textKeys: (keyof Preferences)[] = ['distance', 'hours', 'minutes', 'seconds', 'startDate', 'weeklyKm', 'fitnessDistance', 'fitnessMinutes', 'fitnessSeconds'];
  for (const key of textKeys) if (typeof raw[key] === 'string' && (raw[key] as string).length < 40) (saved as Record<string, unknown>)[key] = raw[key];
  if (DISTANCES.some(distance => distance.value === raw.distance)) saved.distance = raw.distance as string;
  else delete saved.distance;
  if (METHODS.some(method => method.id === raw.methodId)) saved.methodId = raw.methodId as MethodId;
  if (raw.blockOffset === 0 || raw.blockOffset === 1) saved.blockOffset = raw.blockOffset;
  return saved;
}

function SessionCard({ session }: { session: TrainingSession }) {
  const rest = session.type === 'rest';
  const cross = session.type === 'cross';
  const Icon = rest ? Moon : cross ? Bike : session.repetitions ? Repeat2 : session.type === 'long' ? Footprints : session.type === 'tempo' ? Zap : Activity;
  const first = session.segments.find(segment => segment.kind === 'warmup');
  const last = session.segments.find(segment => segment.kind === 'cooldown');
  const rep = session.repetitions;
  return (
    <article className={`session-card session-${session.type}`} aria-label={`${formatDate(session.date, true)}: ${session.title}`}>
      <div className="session-date"><span>{weekday(session.date)}</span><strong>{new Date(`${session.date}T12:00:00Z`).getUTCDate()}</strong><span>{new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' }).format(new Date(`${session.date}T12:00:00Z`))}</span></div>
      <div className="session-main">
        <div className="session-heading"><span className="session-icon"><Icon size={17} aria-hidden="true" /></span><h4>{session.title}</h4></div>
        {!rest && <p className="session-instruction">{session.instruction}</p>}
        {!rest && !cross && (
          <div className="session-steps">
            {rep ? <>
              {first && <div><span>Calienta</span><strong>{formatDuration(first.durationSeconds)} · {formatKm(first.distanceKm)} km</strong>{first.pace && <small>{formatPaceRange(first.pace)}</small>}</div>}
              <div className="work-step"><span>Cada tramo de {shortDistance(rep.distanceMeters)}</span><strong>{exactRange(rep.workSeconds)}</strong></div>
              <div><span>Entre los tramos</span><strong>Trota {exactDuration(rep.recoverySeconds)}</strong></div>
              {last && <div><span>Termina</span><strong>{formatDuration(last.durationSeconds)} · {formatKm(last.distanceKm)} km</strong>{last.pace && <small>{formatPaceRange(last.pace)}</small>}</div>}
            </> : session.segments.map((segment, index) => <div key={`${segment.kind}-${index}`}><span>{segment.label}</span><strong>{formatDuration(segment.durationSeconds)} · {formatKm(segment.distanceKm)} km</strong>{segment.pace && <small>{formatPaceRange(segment.pace)}</small>}</div>)}
          </div>
        )}
        {rest && <p className="rest-copy">{session.instruction}</p>}
      </div>
      <div className="session-total">
        {rest ? <span className="rest-label">Sin carrera</span> : <><span>Total</span><strong>{formatDuration(session.durationSeconds)}</strong>{!cross && <small>{formatKm(session.distanceKm)} km</small>}</>}
      </div>
    </article>
  );
}

export default function Home() {
  const [preferences, setPreferences] = useState<Preferences>(INITIAL);
  const [loaded, setLoaded] = useState(false);
  const method = getMethod(preferences.methodId);
  const update = <K extends keyof Preferences>(key: K, value: Preferences[K]) => setPreferences(previous => ({ ...previous, [key]: value }));

  useEffect(() => {
    let saved: Partial<Preferences> = {};
    try { const value = localStorage.getItem(STORAGE_KEY); if (value) saved = readSaved(JSON.parse(value)); } catch { /* Browser storage is optional. */ }
    const next = { ...INITIAL, startDate: todayInMexico(), ...saved };
    setPreferences(next);
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Preferences remain usable without storage. */ } } }, [preferences, loaded]);

  const result = useMemo(() => {
    try {
      const hours = readNumber(preferences.hours, 'Horas', 0, 23);
      const minutes = readNumber(preferences.minutes, 'Minutos', 0, 59);
      const seconds = readNumber(preferences.seconds, 'Segundos', 0, 59);
      const input: PlanInput = {
        distanceKm: Number(preferences.distance), goalSeconds: hours * 3600 + minutes * 60 + seconds,
        methodId: preferences.methodId, startDate: preferences.startDate,
        weeklyKm: readNumber(preferences.weeklyKm, 'Kilómetros semanales', 8, 250, false),
        daysPerWeek: 5, blockOffset: preferences.blockOffset,
      };
      if (preferences.fitnessMinutes.trim()) input.fitness = {
        distanceKm: Number(preferences.fitnessDistance),
        seconds: readNumber(preferences.fitnessMinutes, 'Minutos de tu marca', 0, 1440) * 60 + readNumber(preferences.fitnessSeconds, 'Segundos de tu marca', 0, 59),
      };
      return { plan: createPlan(input), error: '' };
    } catch (error) { return { plan: null, error: error instanceof Error ? error.message : 'Revisa los datos de tu objetivo.' }; }
  }, [preferences]);
  const plan = result.plan;

  function chooseMethod(id: MethodId) {
    setPreferences(previous => ({ ...previous, methodId: id }));
  }
  function preset(distance: string, hours: string, minutes: string) { setPreferences(previous => ({ ...previous, distance, hours, minutes, seconds: '00' })); }

  return (
    <main className="ritmo-app">
      <header className="app-header"><a href="/" className="brand" aria-label="Ritmo, inicio"><span className="brand-mark"><Activity size={24} strokeWidth={2.5} aria-hidden="true" /></span>ritmo<span className="brand-period">.</span></a><span className="header-note">Menos cuentas. Más kilómetros.</span><span className="live-label"><Zap size={14} aria-hidden="true" /> Se actualiza al momento</span></header>
      <div className="intro"><div><p className="eyebrow">TU ENTRENAMIENTO, CLARO</p><h1>Una meta. Tu forma de llegar.</h1><p>Cambia tu objetivo o el método y mira exactamente qué correr.</p></div></div>
      <div className="workspace">
        <aside className="controls-column" aria-label="Configura tu entrenamiento">
          <section className="control-card goal-card" aria-labelledby="goal-heading">
            <div className="section-heading"><Target size={19} aria-hidden="true" /><h2 id="goal-heading">Mi objetivo</h2></div>
            <label className="field"><span>Quiero correr</span><span className="select-wrap"><select value={preferences.distance} onChange={event => update('distance', event.target.value)} aria-label="Distancia objetivo">{DISTANCES.map(distance => <option key={distance.value} value={distance.value}>{distance.label}</option>)}</select><ChevronDown size={17} aria-hidden="true" /></span></label>
            <fieldset className="time-fieldset"><legend>En este tiempo</legend><div className="time-inputs">{(['hours', 'minutes', 'seconds'] as const).map((key, index) => <label key={key}><input type="number" min="0" max={key === 'hours' ? 23 : 59} inputMode="numeric" value={preferences[key]} onChange={event => update(key, event.target.value)} aria-label={['Horas objetivo', 'Minutos objetivo', 'Segundos objetivo'][index]} /><span>{['horas', 'minutos', 'segundos'][index]}</span></label>)}</div></fieldset>
            <div className="preset-row"><span>Prueba:</span><button type="button" onClick={() => preset('21.0975', '1', '29')}>Medio en 1:29</button><button type="button" onClick={() => preset('10', '0', '50')}>10 km en 50 min</button></div>
            <div className="goal-pace" aria-live="polite"><span>Tu ritmo de competición</span><strong>{plan ? formatClock(plan.target.pace) : '—'}<small>/km</small></strong></div>
          </section>

          <section className="control-card method-card" aria-labelledby="method-heading">
            <div className="section-heading"><Footprints size={19} aria-hidden="true" /><h2 id="method-heading">Elige tu método</h2><span className="quiet-count">6</span></div>
            <fieldset className="method-options"><legend className="sr-only">Método de entrenamiento</legend>{METHODS.map(item => <label className={`method-option ${item.id === method.id ? 'selected' : ''}`} key={item.id}><input type="radio" name="method" value={item.id} checked={item.id === method.id} onChange={() => chooseMethod(item.id)} /><span className="method-name">{item.name}{item.id === method.id && <Check size={14} aria-hidden="true" />}</span><span className="method-short">{item.summary}</span></label>)}</fieldset>
            <div className="method-description" aria-live="polite"><strong>{method.author}</strong><p>{method.characteristic}</p><small>Adaptación a tu calendario de 5 días.</small></div>
          </section>

          <section className="control-card base-card" aria-labelledby="base-heading">
            <div className="section-heading"><SlidersHorizontal size={18} aria-hidden="true" /><h2 id="base-heading">Tu punto de partida</h2></div>
            <div className="paired-fields"><label className="field"><span>Km por semana</span><input type="number" min="8" max="250" step="1" inputMode="decimal" value={preferences.weeklyKm} onChange={event => update('weeklyKm', event.target.value)} /></label><div className="fixed-days"><span>Calendario fijo</span><strong>5 días de carrera</strong><small>2 días de descanso</small></div></div>
            <label className="field"><span>Comenzar el</span><input type="date" value={preferences.startDate} onChange={event => update('startDate', event.target.value)} /></label>
            <details className="recent-details"><summary><span>¿Tienes una marca reciente?</span><ChevronDown size={16} aria-hidden="true" /></summary><p className="field-help">Úsala para calcular los ritmos con tu condición actual. Es opcional.</p><label className="field"><span>Distancia de esa carrera</span><span className="select-wrap"><select value={preferences.fitnessDistance} onChange={event => update('fitnessDistance', event.target.value)}>{DISTANCES.map(distance => <option key={distance.value} value={distance.value}>{distance.label}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></span></label><div className="paired-fields"><label className="field"><span>Minutos totales</span><input type="number" min="0" max="1440" inputMode="numeric" placeholder="Opcional" value={preferences.fitnessMinutes} onChange={event => update('fitnessMinutes', event.target.value)} /></label><label className="field"><span>Segundos</span><input type="number" min="0" max="59" inputMode="numeric" value={preferences.fitnessSeconds} onChange={event => update('fitnessSeconds', event.target.value)} /></label></div>{preferences.fitnessMinutes && <button className="text-button" type="button" onClick={() => update('fitnessMinutes', '')}>Quitar marca reciente</button>}</details>
          </section>
        </aside>

        <div className="results-column">
          {result.error ? <section className="input-error" role="alert"><Info size={21} aria-hidden="true" /><div><h2>Falta ajustar un dato</h2><p>{result.error}</p></div></section> : plan && <>
            <section className="pace-section" aria-labelledby="paces-heading">
              <div className="results-heading"><div><p className="eyebrow">CADA SESIÓN, EN PALABRAS CLARAS</p><h2 id="paces-heading">Así se ven tus ritmos</h2></div><span className={`basis-badge ${plan.paceBasis === 'recent' ? 'basis-recent' : ''}`}><Target size={14} aria-hidden="true" />{plan.paceBasis === 'recent' ? 'Basados en tu marca reciente' : 'Ritmos del objetivo'}</span></div>
              <div className="pace-grid">{plan.examples.map(example => <article className="pace-item" key={example.label}><span className="pace-item-name">{example.label}</span><strong>{example.unit === 'por tramo' ? exactRange(example.time) : `${formatDuration(example.time.fast)}${Math.round(example.time.fast / 60) !== Math.round(example.time.slow / 60) ? ` – ${formatDuration(example.time.slow)}` : ''}`}</strong><span className="pace-example">{example.example} · {example.unit}</span><span className="pace-per-km">{formatPaceRange(example.pace)}</span></article>)}</div>
              {plan.alerts.length > 0 && <div className="plan-notes"><Info size={16} aria-hidden="true" /><div>{plan.alerts.map(alert => <p key={alert}>{alert}</p>)}</div></div>}
            </section>

            <section className="plan-section" aria-labelledby="plan-heading">
              <div className="results-heading plan-top"><div><p className="eyebrow">QUÉ HACER, CUÁNTO Y A QUÉ RITMO</p><h2 id="plan-heading">Tus próximas cuatro semanas</h2><p className="plan-date"><CalendarDays size={15} aria-hidden="true" />{formatDate(plan.weeks[0].startDate)} – {formatDate(plan.weeks[plan.weeks.length - 1].endDate)} · {method.name}</p></div><div className="block-switch" role="group" aria-label="Bloque de entrenamiento"><button type="button" aria-pressed={preferences.blockOffset === 0} onClick={() => update('blockOffset', 0)}>Este bloque</button><button type="button" aria-pressed={preferences.blockOffset === 1} onClick={() => update('blockOffset', 1)}>4 semanas después</button></div></div>
              <div className="weekly-calendar" aria-label="Calendario fijo de cinco días"><p>Tu semana, siempre con esta distribución</p><ol>{WEEK_SCHEDULE.map(day => <li key={day.day} className={`calendar-${day.type}`} aria-label={`${day.day}: ${day.session}`}><span>{day.short}</span><strong>{day.session}</strong></li>)}</ol></div>
              <p className="total-help"><Clock3 size={15} aria-hidden="true" />El tiempo total incluye calentamiento, recuperaciones y enfriamiento.</p>
              <div className="weeks-list">{plan.weeks.map(week => <section className="week-section" key={week.startDate} aria-labelledby={`week-${week.number}`}><header className="week-header"><div><span className="week-number">Semana {week.number}</span><h3 id={`week-${week.number}`}>{formatDate(week.startDate)} – {formatDate(week.endDate)}</h3></div><div className="week-totals"><strong>{formatKm(week.totalKm)} km</strong><span>{formatDuration(week.totalSeconds)}</span></div></header><div className="session-list">{week.days.map(session => <SessionCard key={session.id} session={session} />)}</div></section>)}</div>
            </section>
            <footer className="plan-footer"><details><summary>Sobre este método y sus fuentes <ChevronDown size={15} aria-hidden="true" /></summary><p>Este plan orientativo propio adapta principios de {method.author} a tu calendario de 5 días. No es un plan oficial ni una reproducción de sus tablas.</p><ul>{method.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul></details><span>Tu objetivo y preferencias se guardan en este navegador.</span></footer>
          </>}
        </div>
      </div>
      <div className="sr-only" role="status" aria-live="polite">{plan ? `Plan actualizado. Método ${method.name}, adaptado a 5 días de carrera por semana. Ritmo objetivo ${formatPace(plan.target.pace)}.` : ''}</div>
    </main>
  );
}
