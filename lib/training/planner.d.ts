import type { PlanInput, PlanResult, PlanWeek, TrainingSession } from './types.ts';
export declare function parsePlanInput(raw: unknown): PlanInput;
export interface WeekOptions {
    volumeFactor?: number;
    qualityScale?: number;
    raceWeek?: boolean;
    phase?: string;
    stage?: string;
}
export declare function generateWeek(input: PlanInput, paces: PlanResult['paces'], index: number, options?: WeekOptions): PlanWeek;
export declare function createRaceSession(date: string, input: PlanInput): TrainingSession;
export declare function createPlan(raw: PlanInput): PlanResult;
export declare function isQualitySession(session: Pick<TrainingSession, 'type' | 'hardSeconds'>): boolean;
