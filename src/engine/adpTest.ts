import { hceLimit } from './limit.ts';
import { cleanFloat, roundToHundredth } from './numbers.ts';
import type { RatioGroups, WeightedRatio } from './types.ts';

export interface TestOptions {
  /** Replaces the NHCE ADP. A later version can use it for prior-year testing. */
  nhceAdpOverride?: number;
}

/** The numbered lines of the worksheet. Percent values. */
export interface WorksheetLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
  line7: number;
  line9: number;
}

export type TestStatus = 'pass' | 'fail' | 'deemed-pass';

export interface TestResult {
  status: TestStatus;
  /** `null` when no eligible NHCE exists. The plan is then deemed to pass. */
  lines: WorksheetLines | null;
  hceAdp: number;
}

const FLOAT_TOLERANCE = 1e-9;

/** The average of the ratios, rounded to the nearest hundredth of a point. Employees who defer nothing count as 0. */
export function averageRatio(group: WeightedRatio[]): number {
  const totalWeight = group.reduce((sum, member) => sum + member.weight, 0);
  if (totalWeight <= 0) return 0;
  return roundToHundredth(group.reduce((sum, member) => sum + member.ratio * member.weight, 0) / totalWeight);
}

const hasEmployees = (group: WeightedRatio[]): boolean => group.some((member) => member.weight > 0);

export function runTest(groups: RatioGroups, options: TestOptions = {}): TestResult {
  const hceAdp = averageRatio(groups.hce);
  if (options.nhceAdpOverride === undefined && !hasEmployees(groups.nhce)) {
    return { status: 'deemed-pass', lines: null, hceAdp };
  }
  const line1 = options.nhceAdpOverride ?? averageRatio(groups.nhce);
  const line2 = cleanFloat(1.25 * line1);
  const line3 = cleanFloat(line1 + 2);
  const line4 = cleanFloat(2 * line1);
  const line5 = Math.min(line3, line4);
  const line6 = hceLimit(line1);
  const line9 = cleanFloat(line6 - hceAdp);
  const status = hceAdp <= line6 + FLOAT_TOLERANCE ? 'pass' : 'fail';
  return { status, lines: { line1, line2, line3, line4, line5, line6, line7: hceAdp, line9 }, hceAdp };
}
