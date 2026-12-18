import { limitsFor } from './years/index.ts';
import type { HceReason, PlanYear } from './types.ts';

export interface ClassifyInput {
  owner: boolean;
  /** Pay from this employer in the year before the plan year. `null` means none. */
  priorYearPay: number | null;
}

export interface Classification {
  isHce: boolean;
  reasons: HceReason[];
}

/**
 * `inTopPaidGroup` matters only when the employer elects the top-paid group. Pass `true` when it does not.
 * Pay here is gross pay: the pay limit of 401(a)(17) does not apply to the HCE test.
 */
export function classify(input: ClassifyInput, planYear: PlanYear, inTopPaidGroup = true): Classification {
  if (input.owner) return { isHce: true, reasons: ['owner'] };
  if (input.priorYearPay === null) return { isHce: false, reasons: ['no-pay-last-year'] };
  const threshold = limitsFor(planYear - 1).hceCompThreshold;
  if (input.priorYearPay <= threshold) return { isHce: false, reasons: ['pay-not-above-threshold'] };
  if (!inTopPaidGroup) return { isHce: false, reasons: ['pay-above-threshold', 'not-in-top-paid-group'] };
  return { isHce: true, reasons: ['pay-above-threshold'] };
}
