import type { PaceRange } from './types.ts';

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total % 3600 / 60);
  const remainder = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
}
export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
}
export function formatPace(seconds: number): string { return `${formatClock(seconds)}/km`; }
export function formatPaceRange(pace: PaceRange): string {
  return Math.round(pace.fast) === Math.round(pace.slow) ? formatPace(pace.fast) : `${formatClock(pace.fast)}–${formatClock(pace.slow)}/km`;
}
export function formatKm(distance: number): string { return Number(distance.toFixed(1)).toLocaleString('es-MX'); }
export function formatDate(date: string, weekday = false): string {
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', ...(weekday ? { weekday: 'short' as const } : {}), timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}
export function todayInMexico(): string {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Mexico_City' }).format(new Date());
}
