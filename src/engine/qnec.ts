import { hceLimit, lowestPassingNhceAdp } from './limit.ts';
import { cleanFloat, roundToCents } from './numbers.ts';
import type { TestResult } from './adpTest.ts';

export interface QnecResult {
  /** The percent of pay to give every eligible NHCE. */
  percent: number;
  cost: number;
}

/**
 * A uniform QNEC of q percent of pay raises the ratio of every NHCE who has pay by q points. An NHCE with no pay gets
 * no dollars, so the average rises by q times `paidShare`, the share of NHCEs with pay. A uniform QNEC gives a
 * representative contribution rate of q, so the cap of 26 CFR 1.401(k)-2(a)(6)(iv) is the greater of 5% and 2q, which
 * never limits it.
 */
export function computeQnec(test: TestResult, nhcePayroll: number, paidShare = 1): QnecResult {
  if (test.status !== 'fail' || !test.lines || paidShare <= 0) return { percent: 0, cost: 0 };
  const nhceAdp = test.lines.line1;
  let percent = Math.ceil(cleanFloat(((lowestPassingNhceAdp(test.hceAdp) - nhceAdp) / paidShare) * 100)) / 100;
  while (hceLimit(nhceAdp + percent * paidShare) + 1e-9 < test.hceAdp) percent = cleanFloat(percent + 0.01);
  return { percent, cost: roundToCents((percent / 100) * nhcePayroll) };
}
