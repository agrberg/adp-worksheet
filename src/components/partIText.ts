import type { SafeHarborDesign, TopPaidSummary } from '../engine/index.ts';
import { formatDollars } from '../format.ts';

export const SAFE_HARBOR_LABELS: Record<SafeHarborDesign | 'none', string> = {
  none: 'None: run the test',
  basic: 'Basic match',
  enhanced: 'Enhanced match',
  nonelective: 'Nonelective, 3% of pay',
  qacaMatch: 'QACA match',
  qacaNonelective: 'QACA nonelective, 3% of pay',
};

const count = (value: number): number => Math.round(value);

export function topPaidReadout(summary: TopPaidSummary): string {
  const employees = count(summary.employees);
  const size = count(summary.size);
  const left = count(summary.withoutPay);
  const notCounted = left > 0 ? ` ${left} hired this year ${left === 1 ? 'is' : 'are'} not counted.` : '';
  if (employees === 0) return `Nobody had pay last year, so the group is empty.${notCounted}`;
  if (summary.cutoffPay === null) {
    return `20% of ${employees} people rounds down to 0, so nobody is in the top-paid group.${notCounted}`;
  }
  const split = summary.splitsAtCutoff ? ' Some people at that pay are in the group and some are not.' : '';
  return `The top 20% is ${size} of ${employees} people: pay last year of ${formatDollars(summary.cutoffPay)} or more.${split}${notCounted}`;
}
