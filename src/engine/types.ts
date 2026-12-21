export type { YearLimits, YearSource } from 'ledger-tax/retirement/types';

/** A plan year needs its own limits and the limits of the year before it. */
export type PlanYear = 2024 | 2025 | 2026 | 2027;

/** A ratio in percent (6.5 means 6.5%) with the number of employees that it stands for. */
export interface WeightedRatio {
  ratio: number;
  weight: number;
}

export interface RatioGroups {
  hce: WeightedRatio[];
  nhce: WeightedRatio[];
}

export interface Person {
  /** How many identical employees this row stands for. Fractions are allowed. */
  weight: number;
  pay: number;
  /** Pay from this employer last year. `null` means no pay last year. */
  priorYearPay: number | null;
  /** Owns more than 5% of the business this year or last year. */
  owner: boolean;
  /** Deferral in dollars, Roth included, catch-up included. */
  deferral: number;
  /** Turns 50 or older this year. Catch-up room applies to the refund only for such a person. */
  catchUpEligible?: boolean;
  /** Rows with the same group stand for one cohort. A top-paid cutoff inside a group splits it in equal shares. */
  group?: number;
}

export type TopPaidRounding = 'down' | 'nearest' | 'up';

/** The employer elects the top-paid group. The rounding of the 20% count is the employer's choice. */
export interface TopPaidOptions {
  rounding: TopPaidRounding;
}

export type SafeHarborDesign = 'basic' | 'enhanced' | 'nonelective' | 'qacaMatch' | 'qacaNonelective';

export interface PlanSettings {
  planYear: PlanYear;
  topPaidGroup: TopPaidOptions | null;
  safeHarbor: SafeHarborDesign | 'none';
  /** Gain or loss on a refund before it is paid, as a fraction (0.05 is 5%). */
  earningsRate: number;
}

export type HceReason =
  'owner' | 'pay-above-threshold' | 'pay-not-above-threshold' | 'no-pay-last-year' | 'not-in-top-paid-group';
