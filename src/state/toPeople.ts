import {
  analyze,
  summarizeTopPaid,
  type Analysis,
  type Person,
  type PlanSettings,
  type TopPaidSummary,
} from '../engine/index.ts';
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

/** `null` when the election is off or the Form is in quick-check mode, which has no groups of people. */
export function topPaidSummary(inputs: PlanInputs): TopPaidSummary | null {
  const options = planSettings(inputs).topPaidGroup;
  if (!options || inputs.mode !== 'workforce') return null;
  return summarizeTopPaid(toPeople(inputs.cohorts).people, options);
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
  refundWithEarningsEach: number;
  total: number;
  retainedAsCatchUpTotal: number;
}

/** Sums the refund rows of the engine back into the cohorts that they came from. */
export function refundByCohort({ analysis, rows }: WorkforceAnalysis, cohortCount: number): CohortRefund[] {
  const result: CohortRefund[] = Array.from({ length: cohortCount }, () => ({
    refundEach: 0,
    refundWithEarningsEach: 0,
    total: 0,
    retainedAsCatchUpTotal: 0,
  }));
  if (!analysis.refund) return result;
  analysis.refund.rows.forEach((refundRow, position) => {
    const person = analysis.refundPeople[position];
    const target = result[rows.cohortIndex[person.sourceIndex]];
    target.refundEach += refundRow.refundEach;
    target.refundWithEarningsEach += refundRow.refundWithEarningsEach;
    target.total += refundRow.refundTotal;
    target.retainedAsCatchUpTotal += refundRow.retainedAsCatchUpEach * person.person.weight;
  });
  return result;
}

export interface CohortStatus {
  kind: 'hce' | 'nhce' | 'split' | 'none';
  /** The ratio of a person in the cohort who defers, in percent. */
  adr: number;
}

/** The HCE status and ADR of each cohort. A top-paid cutoff can split one cohort into both groups. */
export function cohortStatuses({ analysis, rows }: WorkforceAnalysis, cohortCount: number): CohortStatus[] {
  return Array.from({ length: cohortCount }, (_, cohort) => {
    const mine = analysis.evaluation.people.filter(
      (person) => rows.cohortIndex[person.sourceIndex] === cohort && person.person.weight > 0,
    );
    if (mine.length === 0) return { kind: 'none', adr: 0 };
    const hceCount = mine.filter((person) => person.isHce).length;
    const kind = hceCount === mine.length ? 'hce' : hceCount === 0 ? 'nhce' : 'split';
    return { kind, adr: Math.max(...mine.map((person) => person.ratio)) };
  });
}
