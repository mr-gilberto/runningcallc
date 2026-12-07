export type MethodId = 'ritmo' | 'daniels' | 'higdon' | 'hansons' | 'pfitzinger' | 'mcmillan' | 'tinman' | 'first';
export type PaceKind = 'easy' | 'recovery' | 'medium' | 'long' | 'threshold' | 'interval' | 'repetition' | 'race';
export type SessionType = 'easy' | 'medium' | 'long' | 'intervals' | 'tempo' | 'rest' | 'cross' | 'race';
export interface PaceRange { fast: number; slow: number }
export interface TrainingMethod {
  id: MethodId;
  name: string;
  author: string;
  summary: string;
  characteristic: string;
  rationale: { basis: string; paces: string; audience: string; chooseWhen: string };
  minDays: number;
  maxDays: number;
  defaultDays: number;
  sources: { title: string; url: string }[];
}
export interface PaceCalculatorInput {
  distanceKm: number;
  goalSeconds: number;
  methodId: MethodId;
  fitness?: { distanceKm: number; seconds: number };
  currentWeeklyKm?: number;
}
export interface PlanInput extends PaceCalculatorInput {
  startDate: string;
  weeklyKm: number;
  daysPerWeek: number;
  blockOffset?: number;
  requestedWeeklyKm?: number;
}
export interface Segment {
  kind: 'warmup' | 'run' | 'recover' | 'cooldown' | 'cross';
  label: string;
  durationSeconds: number;
  distanceKm: number;
  pace?: PaceRange;
  referencePace?: number;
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
  referencePace?: number;
  repetitions?: {
    count: number;
    distanceMeters: number;
    workSeconds: PaceRange;
    referenceWorkSeconds: number;
    recoverySeconds: number;
  };
  segments: Segment[];
  hardSeconds: number;
  workout?: WorkProfile;
  prescription?: QualityPrescription;
  endurance?: { purpose: string; feel: string; paceRule: string; loadRule: string; source: string };
}
export interface WorkProfile { kind: string; pace: PaceRange; limitSeconds: number | null; label: string; purpose: string; feel: string; recovery: string; source: string; intensity: string; }
export interface QualityPrescription {
  category: 'activation' | 'speed' | 'short-interval' | 'long-interval' | 'critical-velocity' | 'threshold' | 'race-specific';
  phase: string; stage: string; paceBasis: 'recent' | 'goal'; intensity: string;
  workKm: number; workSeconds: number; repetitionCount: number; repetitionSeconds: number;
  recoveryCount: number; recoverySeconds: number; recoveryKm: number; recoveryPace: number | null;
  workRecoveryRatio: number | null; weeklyWorkFraction: number; workBudgetKm: number;
  loadRule: string; loadSource: string; recoveryRule: string; recoverySource: string; paceChangeRule: string;
  violations: string[];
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
  referencePace: number;
  referenceTime: number;
}
export interface SeriesReference {
  distanceMeters: number;
  pace: PaceRange;
  referencePace: number;
  seconds: PaceRange;
  referenceSeconds: number;
  withinDuration: boolean;
  durationLimitSeconds: number | null;
  durationNote: string | null;
}
export interface SeriesCatalogue {
  shortProfile: WorkProfile;
  longProfile: WorkProfile;
  sustainedProfile: WorkProfile;
  sustained: SeriesReference[];
  short: SeriesReference[];
  long: { distanceMeters: number; fast: SeriesReference; controlled: SeriesReference }[];
}
export interface PaceCalculatorResult {
  method: TrainingMethod;
  paceBasis: 'goal' | 'recent';
  raceBasis: 'goal' | 'equivalence' | 'vickers';
  fitnessReference: {distanceKm: number; seconds: number} | null;
  target: { distanceKm: number; seconds: number; pace: number };
  vdot: number;
  paces: Record<PaceKind, PaceRange>;
  examples: PaceExample[];
  series: SeriesCatalogue;
  alerts: string[];
}
export interface PlanResult extends PaceCalculatorResult {
  weeks: PlanWeek[];
  totalKm: number;
  totalSeconds: number;
}
export interface PreparationInput extends PaceCalculatorInput {
  weeklyKm: number;
  daysPerWeek: number;
  weeks?: number;
}
export type PreparationPhase = 'build' | 'recovery' | 'taper' | 'race';
export interface PreparationSession extends Omit<TrainingSession, 'date'> {
  weekday: number;
}
export interface PreparationWeek extends Omit<PlanWeek, 'startDate' | 'endDate' | 'days'> {
  weeksToRace: number;
  phase: PreparationPhase;
  stage?: string;
  days: PreparationSession[];
}
export interface PreparationResult extends PaceCalculatorResult {
  daysPerWeek: number;
  recommendedWeeks: number;
  weeks: PreparationWeek[];
  totalKm: number;
  totalSeconds: number;
}
