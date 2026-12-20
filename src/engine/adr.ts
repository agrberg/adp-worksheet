import { roundToHundredth } from './numbers.ts';
import type { YearLimits } from './types.ts';

export interface CountedAmounts {
  payCounted: number;
  /** Capped at the deferral limit. Dollars above it are catch-up and do not count. */
  deferralCounted: number;
}

export function countedAmounts(pay: number, deferral: number, limits: YearLimits): CountedAmounts {
  return {
    payCounted: Math.min(pay, limits.compensationLimit),
    deferralCounted: Math.min(deferral, limits.electiveDeferralLimit),
  };
}

/** The actual deferral ratio in percent, rounded to the nearest hundredth of a point. */
export function adr(pay: number, deferral: number, limits: YearLimits): number {
  const { payCounted, deferralCounted } = countedAmounts(pay, deferral, limits);
  return payCounted > 0 ? roundToHundredth((deferralCounted / payCounted) * 100) : 0;
}
