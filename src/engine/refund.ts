import { averageRatio } from './adpTest.ts';
import { roundToCents } from './numbers.ts';

export interface RefundRow {
  weight: number;
  /** ADR in percent. */
  ratio: number;
  payCounted: number;
  deferralCounted: number;
  catchUpRoom: number;
}

export interface RefundRowResult {
  /** Step 1: dollars above the ceiling ratio, for one person. */
  excessEach: number;
  /** Step 2: this person's share of the total excess. */
  apportionedEach: number;
  /** The part of the share that the person keeps in the plan as catch-up. */
  retainedAsCatchUpEach: number;
  refundEach: number;
  refundWithEarningsEach: number;
  /** The refund of every person in the row. */
  refundTotal: number;
}

export interface RefundResult {
  ceilingRatio: number | null;
  ceilingDollars: number | null;
  totalExcess: number;
  rows: RefundRowResult[];
  totalRefund: number;
  totalRetainedAsCatchUp: number;
}

const ZERO_ROW: RefundRowResult = {
  excessEach: 0,
  apportionedEach: 0,
  retainedAsCatchUpEach: 0,
  refundEach: 0,
  refundWithEarningsEach: 0,
  refundTotal: 0,
};

const emptyResult = (rows: RefundRow[]): RefundResult => ({
  ceilingRatio: null,
  ceilingDollars: null,
  totalExcess: 0,
  rows: rows.map(() => ZERO_ROW),
  totalRefund: 0,
  totalRetainedAsCatchUp: 0,
});

/** Step 1 of 26 CFR 1.401(k)-2(b)(2)(ii): the ceiling R at which the HCE average of min(ratio, R) equals the limit. */
function ceilingRatio(rows: RefundRow[], limit: number): number {
  const totalWeight = rows.reduce((sum, row) => sum + row.weight, 0);
  const ascending = [...rows].sort((a, b) => a.ratio - b.ratio);
  let weightBelow = 0;
  let sumBelow = 0;
  for (let index = 0; index < ascending.length; index++) {
    const weightAbove = totalWeight - weightBelow;
    const candidate = (limit * totalWeight - sumBelow) / weightAbove;
    const lower = index === 0 ? 0 : ascending[index - 1].ratio;
    if (candidate >= lower && candidate <= ascending[index].ratio) return candidate;
    weightBelow += ascending[index].weight;
    sumBelow += ascending[index].weight * ascending[index].ratio;
  }
  return ascending[ascending.length - 1].ratio;
}

/** Step 2 of 26 CFR 1.401(k)-2(b)(2)(iii): the ceiling L at which the HCE dollars above L add up to the total excess. */
function ceilingDollars(rows: RefundRow[], totalExcess: number): number {
  const descending = [...rows].sort((a, b) => b.deferralCounted - a.deferralCounted);
  let weightAbove = 0;
  let sumAbove = 0;
  for (let index = 0; index < descending.length; index++) {
    weightAbove += descending[index].weight;
    sumAbove += descending[index].weight * descending[index].deferralCounted;
    const candidate = (sumAbove - totalExcess) / weightAbove;
    const next = index + 1 < descending.length ? descending[index + 1].deferralCounted : 0;
    if (candidate >= next && candidate <= descending[index].deferralCounted) return Math.max(candidate, 0);
  }
  return 0;
}

/** Both steps are separate on purpose: the ratios set the total, and the dollars decide who pays it. */
export function computeRefund(rows: RefundRow[], limit: number, earningsRate = 0): RefundResult {
  if (rows.length === 0 || averageRatio(rows) <= limit + 1e-9) return emptyResult(rows);

  const ratioCeiling = ceilingRatio(rows, limit);
  const excesses = rows.map((row) => (Math.max(0, row.ratio - ratioCeiling) / 100) * row.payCounted);
  const totalExcess = rows.reduce((sum, row, index) => sum + row.weight * excesses[index], 0);

  const dollarCeiling = ceilingDollars(rows, totalExcess);
  const results = rows.map((row, index): RefundRowResult => {
    const apportioned = Math.max(0, row.deferralCounted - dollarCeiling);
    const retained = Math.min(apportioned, row.catchUpRoom);
    const refund = apportioned - retained;
    return {
      excessEach: roundToCents(excesses[index]),
      apportionedEach: roundToCents(apportioned),
      retainedAsCatchUpEach: roundToCents(retained),
      refundEach: roundToCents(refund),
      refundWithEarningsEach: roundToCents(refund * (1 + earningsRate)),
      refundTotal: roundToCents(refund * row.weight),
    };
  });

  return {
    ceilingRatio: ratioCeiling,
    ceilingDollars: dollarCeiling,
    totalExcess: roundToCents(totalExcess),
    rows: results,
    totalRefund: roundToCents(results.reduce((sum, row) => sum + row.refundTotal, 0)),
    totalRetainedAsCatchUp: roundToCents(
      results.reduce((sum, row, index) => sum + row.retainedAsCatchUpEach * rows[index].weight, 0),
    ),
  };
}
