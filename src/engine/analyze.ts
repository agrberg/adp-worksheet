import { lowestPassingNhceAdp } from './limit.ts';
import { computeQnec, type QnecResult } from './qnec.ts';
import { computeRefund, type RefundResult } from './refund.ts';
import { evaluatePlan, type PersonResult, type PlanResult } from './run.ts';
import { safeHarborCosts, type SafeHarborCost } from './safeHarbor.ts';
import type { TestResult } from './adpTest.ts';
import type { Person, PlanSettings, SafeHarborDesign } from './types.ts';

export type PlanStatus = 'pass' | 'fail' | 'deemed-pass' | 'exempt';

export interface Analysis {
  status: PlanStatus;
  evaluation: PlanResult;
  /** `null` when a safe harbor design exempts the plan from the test. */
  test: TestResult | null;
  /** `null` when the plan is exempt. All zero when the plan passes. */
  refund: RefundResult | null;
  /** The person that each entry in `refund.rows` is for, in the same order. */
  refundPeople: PersonResult[];
  qnec: QnecResult | null;
  safeHarborCosts: Record<SafeHarborDesign, SafeHarborCost>;
  /** For a plan that passes: how much room is left. */
  headroom: { hceAdpPoints: number; lowestPassingNhceAdp: number } | null;
}

export function analyze(people: Person[], settings: PlanSettings): Analysis {
  const evaluation = evaluatePlan(people, settings.planYear, { topPaidGroup: settings.topPaidGroup });
  const costs = safeHarborCosts(evaluation.people);
  if (settings.safeHarbor !== 'none') {
    return {
      status: 'exempt',
      evaluation,
      test: null,
      refund: null,
      refundPeople: [],
      qnec: null,
      safeHarborCosts: costs,
      headroom: null,
    };
  }

  const { test } = evaluation;
  const hceResults = evaluation.people.filter((result) => result.isHce);
  const hceRows = hceResults.map((result) => ({
    weight: result.person.weight,
    ratio: result.ratio,
    payCounted: result.counted.payCounted,
    deferralCounted: result.counted.deferralCounted,
    catchUpRoom: result.catchUpRoom,
  }));
  const nhceResults = evaluation.people.filter((result) => !result.isHce);
  const nhcePayroll = nhceResults.reduce((sum, result) => sum + result.person.weight * result.counted.payCounted, 0);
  const nhceWeight = nhceResults.reduce((sum, result) => sum + result.person.weight, 0);
  const paidNhceWeight = nhceResults
    .filter((result) => result.counted.payCounted > 0)
    .reduce((sum, result) => sum + result.person.weight, 0);

  const limit = test.status === 'fail' && test.lines ? test.lines.line6 : Number.POSITIVE_INFINITY;
  return {
    status: test.status,
    evaluation,
    test,
    refund: computeRefund(hceRows, limit, settings.earningsRate),
    refundPeople: hceResults,
    qnec: computeQnec(test, nhcePayroll, nhceWeight > 0 ? paidNhceWeight / nhceWeight : 1),
    safeHarborCosts: costs,
    headroom:
      test.status === 'pass' && test.lines
        ? { hceAdpPoints: test.lines.line9, lowestPassingNhceAdp: lowestPassingNhceAdp(test.hceAdp) }
        : null,
  };
}
