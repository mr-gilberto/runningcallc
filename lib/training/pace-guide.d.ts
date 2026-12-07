import type { PaceKind, PaceRange, SeriesCatalogue, SeriesReference } from './types.ts';
export declare function splitReference(pace: PaceRange, distanceMeters: number, durationLimitSeconds?: number): SeriesReference;
export declare function shorterSeriesReference(row: SeriesReference): SeriesReference | null;
export declare function buildSeriesCatalogue(paces: Record<PaceKind, PaceRange>, methodId?: import('./types.ts').MethodId, options?: {distanceKm?: number; week?: number; activation?: boolean; specific?: boolean}): SeriesCatalogue;
