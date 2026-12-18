export interface YearSource {
  notice: string;
  url: string;
}

export interface YearLimits {
  year: number;
  /** 402(g)(1): the most one person can defer to a 401(k) plan in this year. */
  electiveDeferralLimit: number;
  /** 401(a)(17): the most pay that the plan can count. */
  compensationLimit: number;
  /** 414(q)(1)(B): pay in this year above this amount makes an employee an HCE in the next plan year. */
  hceCompThreshold: number;
  /** 414(v)(2)(B)(i): the catch-up limit for age 50 and older. */
  catchUpLimit: number;
  source: YearSource;
}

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
}

export type HceReason =
  'owner' | 'pay-above-threshold' | 'pay-not-above-threshold' | 'no-pay-last-year' | 'not-in-top-paid-group';
