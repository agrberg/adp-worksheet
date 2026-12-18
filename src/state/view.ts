import {
  computeQnec,
  lowestPassingNhceAdp,
  runTest,
  type Analysis,
  type PlanStatus,
  type TestResult,
} from '../engine/index.ts';
import { formatPoints } from '../format.ts';
import { analyzeWorkforce, type WorkforceAnalysis } from './toPeople.ts';
import type { PlanInputs } from './types.ts';

/** What every part below Part II needs, for both input modes. */
export interface CalcView {
  status: PlanStatus;
  test: TestResult | null;
  headroom: Analysis['headroom'];
  /** The QNEC rate in percent of pay. 0 when the plan does not fail. */
  qnecPercent: number;
  /** `null` in quick-check mode: two averages give no dollars. */
  workforce: WorkforceAnalysis | null;
}

export function buildView(inputs: PlanInputs): CalcView {
  if (inputs.mode === 'workforce') {
    const workforce = analyzeWorkforce(inputs);
    const { analysis } = workforce;
    return {
      status: analysis.status,
      test: analysis.test,
      headroom: analysis.headroom,
      qnecPercent: analysis.qnec?.percent ?? 0,
      workforce,
    };
  }
  const test = runTest({
    hce: [{ ratio: inputs.quickHceAdp, weight: 1 }],
    nhce: [{ ratio: inputs.quickNhceAdp, weight: 1 }],
  });
  const exempt = inputs.safeHarbor !== 'none';
  return {
    status: exempt ? 'exempt' : test.status,
    test: exempt ? null : test,
    headroom:
      !exempt && test.status === 'pass' && test.lines
        ? { hceAdpPoints: test.lines.line9, lowestPassingNhceAdp: lowestPassingNhceAdp(test.hceAdp) }
        : null,
    qnecPercent: exempt ? 0 : computeQnec(test, 0).percent,
    workforce: null,
  };
}

/** The margin in words, for the stamp. */
export function marginSentence(view: CalcView): string {
  if (view.status === 'exempt') return 'A safe harbor design skips the test.';
  if (view.status === 'deemed-pass' || !view.test?.lines) return 'No eligible NHCEs, so the plan is deemed to pass.';
  const margin = view.test.lines.line9;
  if (Math.abs(margin) < 0.005) return 'The HCE ADP is exactly at the limit.';
  const points = formatPoints(margin);
  return margin > 0 ? `The HCE ADP is ${points} under the limit.` : `The HCE ADP is ${points} over the limit.`;
}
