import type { PlanYear, SafeHarborDesign } from '../engine/index.ts';

export type DeferralUnit = 'percent' | 'dollars';

/** One row of the ledger: a group of employees with the same pay and the same habits. */
export interface Cohort {
  id: string;
  label: string;
  headcount: number;
  pay: number;
  /** `null` means the same as `pay`. */
  priorYearPay: number | null;
  newHire: boolean;
  owner: boolean;
  catchUpEligible: boolean;
  /** Percent of the headcount that defers. The rest defer nothing. */
  participation: number;
  deferral: number;
  deferralUnit: DeferralUnit;
}

export type InputMode = 'workforce' | 'quick';

/** Part I and Part II. Only this shape can go into a share link. */
export interface PlanInputs {
  planYear: PlanYear;
  topPaidGroup: boolean;
  safeHarbor: SafeHarborDesign | 'none';
  /** Percent. */
  earningsRate: number;
  /** Percent. */
  rothShare: number;
  mode: InputMode;
  cohorts: Cohort[];
  /** Percent. Used in quick mode. */
  quickHceAdp: number;
  quickNhceAdp: number;
}
