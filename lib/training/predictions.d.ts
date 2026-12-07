export type PredictionModelId = 'daniels' | 'riegel' | 'cameron' | 'personal';
export interface RacePerformance { distanceKm: number; seconds: number; }
export interface EquivalentPerformance extends RacePerformance { pace: number; }
export declare const RACE_DISTANCES: readonly number[];
export declare const PREDICTION_MODELS: readonly { id: PredictionModelId; name: string; explanation: string; source: string; }[];
export declare function validatePerformance(performance: RacePerformance): number;
export declare function calibratedExponent(first: RacePerformance, second: RacePerformance): number;
export declare function equivalentPerformances(performance: RacePerformance, modelId?: PredictionModelId, secondPerformance?: RacePerformance): EquivalentPerformance[];
export declare function predictFrom10K(seconds: number, modelId?: PredictionModelId): EquivalentPerformance[];
