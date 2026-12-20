import { countedAmounts, limitsFor, type Analysis, type HceReason } from '../engine/index.ts';
import { DEFAULT_PRESET } from '../presets/index.ts';
import { withPlanYear } from './deferralDefault.ts';
import { youCohort, type PersonalInputs } from './personal.ts';
import { analyzeWorkforce, cohortStatuses, refundByCohort } from './toPeople.ts';
import type { PlanInputs } from './types.ts';

export interface YouResult {
  /** The workforce is empty or in quick-check mode, so an invented example workforce gives the plan context. */
  usedExampleWorkforce: boolean;
  kind: 'hce' | 'nhce' | 'split';
  reasons: HceReason[];
  /** The HCE pay threshold of the look-back year. */
  threshold: number;
  adr: number;
  payCounted: number;
  deferralCounted: number;
  payCapped: boolean;
  deferralCapped: boolean;
  analysis: Analysis;
  refundEach: number;
  refundWithEarningsEach: number;
  retainedAsCatchUp: number;
  /** The NHCE ADP of the plan without you, and with you. `null` when the plan has no test. */
  nhceAdpWithout: number | null;
  nhceAdpWith: number | null;
}

/** Evaluates one person against the plan. Returns `null` until a pay is entered. */
export function evaluateYou(plan: PlanInputs, personal: PersonalInputs): YouResult | null {
  if (personal.yourPay <= 0) return null;
  const usedExampleWorkforce = plan.mode !== 'workforce' || plan.cohorts.length === 0;
  const context: PlanInputs = usedExampleWorkforce
    ? { ...plan, mode: 'workforce', cohorts: withPlanYear(DEFAULT_PRESET.inputs, plan.planYear).cohorts }
    : plan;
  const index = context.cohorts.length;
  const without = analyzeWorkforce(context);
  const withYou = analyzeWorkforce({ ...context, cohorts: [...context.cohorts, youCohort(personal)] });

  const status = cohortStatuses(withYou, index + 1)[index];
  const rows = withYou.analysis.evaluation.people.filter(
    (person) => withYou.rows.cohortIndex[person.sourceIndex] === index && person.person.weight > 0,
  );
  const mine = rows[0];
  const limits = limitsFor(plan.planYear);
  const counted = countedAmounts(personal.yourPay, mine.person.deferral, limits);
  const refund = refundByCohort(withYou, index + 1)[index];

  return {
    usedExampleWorkforce,
    kind: status.kind === 'none' ? 'nhce' : status.kind,
    reasons: mine.reasons,
    threshold: limitsFor(plan.planYear - 1).hceCompThreshold,
    adr: status.adr,
    payCounted: counted.payCounted,
    deferralCounted: counted.deferralCounted,
    payCapped: personal.yourPay > limits.compensationLimit,
    deferralCapped: mine.person.deferral > limits.electiveDeferralLimit,
    analysis: withYou.analysis,
    refundEach: refund.refundEach,
    refundWithEarningsEach: refund.refundWithEarningsEach,
    retainedAsCatchUp: refund.retainedAsCatchUpTotal,
    nhceAdpWithout: without.analysis.test?.lines?.line1 ?? null,
    nhceAdpWith: withYou.analysis.test?.lines?.line1 ?? null,
  };
}
