import type { WorkProfile, TrainingSession, QualityPrescription } from './types.ts';
export interface QualityPolicy {
  fraction: number; absoluteKm: number; timeLimitSeconds: number; specificIntervals: boolean; continuous: boolean;
  repetitionLimitSeconds: number | null; minimumRepetitionSeconds: number | null; activation: boolean;
  loadRule: string; loadSource: string; recoveryRule: string; recoverySource: string; evidenceSource: string;
}
export declare function qualityPolicy(profile: WorkProfile, methodId: string, options?: { distanceKm?: number; activation?: boolean }): QualityPolicy;
export declare function recoveryFor(profile: WorkProfile, policy: QualityPolicy, methodId: string, workSeconds: number, weekIndex: number, recoveryPace: number): number;
export declare function describePrescription(session: TrainingSession, options: { policy: QualityPolicy; weeklyKm: number; workBudgetKm: number; paceBasis: 'recent' | 'goal'; phase?: string; stage?: string }): QualityPrescription;
