import type { PreparationInput, PreparationPhase, PreparationResult } from './types.ts';
export declare function recommendedPreparationWeeks(distanceKm: number): number;
export declare function preparationLoad(index: number, weeks: number, distanceKm: number): {
    factor: number;
    phase: PreparationPhase;
    qualityScale: number;
};
export declare function createPreparation(raw: PreparationInput): PreparationResult;
