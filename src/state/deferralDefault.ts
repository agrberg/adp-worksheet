import { classify, limitsFor, type PlanYear } from '../engine/index.ts';
import { lookBackPay } from './toPeople.ts';
import type { Cohort, PlanInputs } from './types.ts';

/** The deferral of a new group, and of a group that stops being highly compensated. */
export const NHCE_DEFAULT_PERCENT = 5;

const isHce = (cohort: Cohort, planYear: PlanYear): boolean =>
  classify({ owner: cohort.owner, priorYearPay: lookBackPay(cohort) }, planYear).isHce;

/**
 * An HCE group starts at the year's deferral limit in dollars. This moves only a deferral that is still the default
 * of the other kind, so a number that a person typed is never replaced.
 */
export function withDeferralDefault(before: Cohort, after: Cohort, planYear: PlanYear): Cohort {
  const nowHce = isHce(after, planYear);
  if (isHce(before, planYear) === nowHce) return after;
  const limit = limitsFor(planYear).electiveDeferralLimit;
  if (nowHce && after.deferralUnit === 'percent' && after.deferral === NHCE_DEFAULT_PERCENT) {
    return { ...after, deferralUnit: 'dollars', deferral: limit };
  }
  if (!nowHce && after.deferralUnit === 'dollars' && after.deferral === limit) {
    return { ...after, deferralUnit: 'percent', deferral: NHCE_DEFAULT_PERCENT };
  }
  return after;
}

/**
 * Moves a plan to another plan year. A group that defers the old year's limit in dollars defers the new year's
 * limit, so an example or a maxed-out group follows the year that is chosen.
 */
export function withPlanYear(inputs: PlanInputs, planYear: PlanYear): PlanInputs {
  const from = limitsFor(inputs.planYear).electiveDeferralLimit;
  const to = limitsFor(planYear).electiveDeferralLimit;
  return {
    ...inputs,
    planYear,
    cohorts: inputs.cohorts.map((cohort) =>
      cohort.deferralUnit === 'dollars' && cohort.deferral === from ? { ...cohort, deferral: to } : cohort,
    ),
  };
}
