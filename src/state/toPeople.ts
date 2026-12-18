import { analyze, type Analysis, type Person, type PlanSettings, type RefundRowResult } from '../engine/index.ts';
import type { Cohort, PlanInputs } from './types.ts';

export interface PeopleRows {
  people: Person[];
  /** For each person row, the index of the cohort it came from. */
  cohortIndex: number[];
}

/** The pay of the look-back year. A new hire has none, and a blank box means the same as this year. */
export const lookBackPay = (cohort: Cohort): number | null =>
  cohort.newHire ? null : (cohort.priorYearPay ?? cohort.pay);

const deferralDollars = (cohort: Cohort): number =>
  cohort.deferralUnit === 'percent' ? (cohort.pay * cohort.deferral) / 100 : cohort.deferral;

/** Participation splits a cohort into a row of savers and a row of non-savers. Empty rows are left out. */
export function toPeople(cohorts: Cohort[]): PeopleRows {
  const people: Person[] = [];
  const cohortIndex: number[] = [];
  cohorts.forEach((cohort, index) => {
    const base = {
      pay: cohort.pay,
      priorYearPay: lookBackPay(cohort),
      owner: cohort.owner,
      catchUpEligible: cohort.catchUpEligible,
      group: index,
    };
    const savers = (cohort.headcount * cohort.participation) / 100;
    const nonSavers = cohort.headcount - savers;
    if (savers > 0) {
      people.push({ ...base, weight: savers, deferral: deferralDollars(cohort) });
      cohortIndex.push(index);
    }
    if (nonSavers > 0) {
      people.push({ ...base, weight: nonSavers, deferral: 0 });
      cohortIndex.push(index);
    }
  });
  return { people, cohortIndex };
}

export function planSettings(inputs: PlanInputs): PlanSettings {
  return {
    planYear: inputs.planYear,
    topPaidGroup: inputs.topPaidGroup ? { rounding: 'down' } : null,
    safeHarbor: inputs.safeHarbor,
    earningsRate: inputs.earningsRate / 100,
  };
}

export interface WorkforceAnalysis {
  analysis: Analysis;
  rows: PeopleRows;
}

export function analyzeWorkforce(inputs: PlanInputs): WorkforceAnalysis {
  const rows = toPeople(inputs.cohorts);
  return { analysis: analyze(rows.people, planSettings(inputs)), rows };
}

export interface CohortRefund {
  /** Refund for one person of the cohort. Zero for an NHCE cohort. */
  refundEach: number;
  total: number;
  retainedAsCatchUpTotal: number;
}

/** Sums the refund rows of the engine back into the cohorts that they came from. */
export function refundByCohort({ analysis, rows }: WorkforceAnalysis, cohortCount: number): CohortRefund[] {
  const result: CohortRefund[] = Array.from({ length: cohortCount }, () => ({
    refundEach: 0,
    total: 0,
    retainedAsCatchUpTotal: 0,
  }));
  if (!analysis.refund) return result;
  const hceRows = analysis.evaluation.people.filter((person) => person.isHce);
  hceRows.forEach((person, position) => {
    const refundRow: RefundRowResult | undefined = analysis.refund?.rows[position];
    if (!refundRow) return;
    const target = result[rows.cohortIndex[person.sourceIndex]];
    target.refundEach += refundRow.refundEach;
    target.total += refundRow.refundTotal;
    target.retainedAsCatchUpTotal += refundRow.retainedAsCatchUpEach * person.person.weight;
  });
  return result;
}
