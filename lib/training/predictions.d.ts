export type PredictionModelId = 'daniels' | 'riegel';
export interface RacePerformance { distanceKm: number; seconds: number; }
export interface EquivalentPerformance extends RacePerformance { pace: number; }
export declare const RACE_DISTANCES: readonly number[];
export declare const PREDICTION_MODELS: readonly { id: PredictionModelId; name: string; explanation: string; source: string; }[];
export declare function equivalentPerformances(performance: RacePerformance, modelId?: PredictionModelId): EquivalentPerformance[];
export declare function predictFrom10K(seconds: number, modelId?: PredictionModelId): EquivalentPerformance[];
