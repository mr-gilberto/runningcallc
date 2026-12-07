import type { PaceCalculatorInput, PaceKind, PaceRange } from './types.ts';
export declare const midPace: (range: PaceRange) => number;
export declare function referencePace(pace: PaceRange): number;
export declare function goalTimeBounds(distanceKm: number): { minSeconds: number; maxSeconds: number };
export declare function calculatePaces(input: PaceCalculatorInput): {
    paces: Record<PaceKind, PaceRange>;
    vdot: number;
    raceBasis: 'goal' | 'equivalence' | 'vickers';
    raceAlert: string;
};
