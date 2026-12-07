import type { MethodId } from './types.ts';
export interface VolumeLevel { id: string; name: string; description: string; regularMinutes?: number[]; longMinutes?: number[]; weeklyRange?: number[]; entryKm?: number; }
export declare function getVolumeLevels(methodId: MethodId, distanceKm: number): VolumeLevel[];
export declare function selectVolumeLevel(methodId: MethodId, distanceKm: number, levelId?: string): VolumeLevel | null;
