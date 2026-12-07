import type { MethodId } from './types.ts';
export interface VolumeReference {
  weeklyKm: number;
  attribution: 'published' | 'derived' | 'adapted';
  label: string;
  explanation: string;
  source: { title: string; url: string };
}
export declare function getVolumeReference(methodId: MethodId, distanceKm: number, options?: { levelId?: string; daysPerWeek?: number; currentWeeklyKm?: number; paceBasis?: 'goal' | 'recent'; paces?: import('./types.ts').PaceCalculatorResult['paces'] }): VolumeReference;
export declare function startingVolume(proposedKm: number, actualKm?: number): {weeklyKm: number; limited: boolean};
