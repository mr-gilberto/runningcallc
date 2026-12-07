import type { RacePerformance } from './predictions.js';
export interface ObservedRange { low: number; high: number; n: number; version: string; label: string; source: string; }
export interface ForecastRow { distanceKm: number; seconds: number | null; pace: number | null; kind: string; model: string; name: string; source?: string; range: ObservedRange | null; warnings: string[]; }
export interface ForecastInput { performance: RacePerformance; secondPerformance?: RacePerformance; weeklyKm?: number; sex?: string; model?: string; raceDate?: string; secondDate?: string; today?: string; }
export declare const FORECAST_SOURCES: Readonly<Record<string, string>>;
export declare function vickersMarathon(first: RacePerformance, weeklyKm: number, second?: RacePerformance): number;
export declare function valenciaMarathon(half: RacePerformance, sex: string): number;
export declare function forecastRaces(input: ForecastInput): { rows: ForecastRow[]; warnings: string[]; basis: RacePerformance; weeklyKm: number | null; };
export declare function predictHalfFromCooper(meters: number): { distanceKm: number; seconds: number; pace: number; source: string; warnings: string[]; };
export declare function estimateCriticalSpeed(efforts: { distanceM: number; seconds: number }[]): { speedMs: number; pace: number; dPrimeM: number; rSquared: number; source: string; warnings: string[]; };
