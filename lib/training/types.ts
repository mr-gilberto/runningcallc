export type MethodId = 'daniels' | 'higdon' | 'hansons' | 'pfitzinger' | '8020' | 'first';
export type PaceKind = 'easy' | 'recovery' | 'medium' | 'long' | 'threshold' | 'interval' | 'repetition' | 'race';
export type SessionType = 'easy' | 'medium' | 'long' | 'intervals' | 'tempo' | 'rest' | 'cross';
export interface PaceRange { fast: number; slow: number }
export interface TrainingMethod {
  id: MethodId;
  name: string;
  author: string;
  summary: string;
  characteristic: string;
  minDays: number;
  maxDays: number;
  defaultDays: number;
  sources: { title: string; url: string }[];
}
export interface PlanInput {
  distanceKm: number;
  goalSeconds: number;
  methodId: MethodId;
  startDate: string;
  weeklyKm: number;
  daysPerWeek: number;
  blockOffset?: number;
  fitness?: { distanceKm: number; seconds: number };
}
export interface Segment {
  kind: 'warmup' | 'run' | 'recover' | 'cooldown' | 'cross';
  label: string;
  durationSeconds: number;
  distanceKm: number;
  pace?: PaceRange;
}
export interface TrainingSession {
  id: string;
  date: string;
  type: SessionType;
  title: string;
  instruction: string;
  distanceKm: number;
  durationSeconds: number;
  durationRange: { min: number; max: number };
  paceRange?: PaceRange;
  repetitions?: {
    count: number;
    distanceMeters: number;
    workSeconds: PaceRange;
    recoverySeconds: number;
  };
  segments: Segment[];
  hardSeconds: number;
}
export interface PlanWeek {
  number: number;
  startDate: string;
  endDate: string;
  totalKm: number;
  totalSeconds: number;
  qualityPercent: number;
  days: TrainingSession[];
}
export interface PaceExample {
  label: string;
  pace: PaceRange;
  example: string;
  time: PaceRange;
  unit: 'por tramo' | 'en total';
}
export interface PlanResult {
  method: TrainingMethod;
  paceBasis: 'goal' | 'recent';
  target: { distanceKm: number; seconds: number; pace: number };
  vdot: number;
  paces: Record<PaceKind, PaceRange>;
  weeks: PlanWeek[];
  examples: PaceExample[];
  totalKm: number;
  totalSeconds: number;
  alerts: string[];
}
