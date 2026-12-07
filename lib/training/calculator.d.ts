import type { PaceCalculatorInput, PaceCalculatorResult } from './types.ts';
export declare function parseCalculatorInput(raw: unknown): PaceCalculatorInput;
export declare function createCalculator(raw: PaceCalculatorInput): PaceCalculatorResult;
