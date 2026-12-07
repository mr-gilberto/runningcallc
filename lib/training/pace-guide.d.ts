import type { PaceKind, PaceRange, SeriesCatalogue, SeriesReference } from './types.ts';
export declare function splitReference(pace: PaceRange, distanceMeters: number, durationLimitSeconds?: number): SeriesReference;
export declare function buildSeriesCatalogue(paces: Record<PaceKind, PaceRange>): SeriesCatalogue;
