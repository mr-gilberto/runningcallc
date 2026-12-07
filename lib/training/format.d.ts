import type { PaceRange } from './types.ts';
export declare function formatClock(seconds: number): string;
export declare function formatDuration(seconds: number): string;
export declare function formatPace(seconds: number): string;
export declare function formatPaceRange(pace: PaceRange): string;
export declare function formatKm(distance: number): string;
export declare function formatDate(date: string, weekday?: boolean): string;
export declare function todayInMexico(): string;
