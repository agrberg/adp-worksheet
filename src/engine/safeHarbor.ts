import { roundToCents } from './numbers.ts';
import type { PersonResult } from './run.ts';
import type { SafeHarborDesign } from './types.ts';

export interface SafeHarborCost {
  cost: number;
  /** Cost as a percent of the capped pay of the people included. */
  percentOfPayroll: number;
}

export interface SafeHarborOptions {
  /** The required contribution is for NHCEs only. Turn this on to price the same formula for HCEs too. */
  includeHces?: boolean;
}

/** The match in percent of pay, for a deferral ratio in percent. */
const MATCH_RATE: Record<'basic' | 'enhanced' | 'qacaMatch', (ratio: number) => number> = {
  basic: (ratio) => Math.min(ratio, 3) + 0.5 * Math.min(Math.max(ratio - 3, 0), 2),
  enhanced: (ratio) => Math.min(ratio, 4),
  qacaMatch: (ratio) => Math.min(ratio, 1) + 0.5 * Math.min(Math.max(ratio - 1, 0), 5),
};

const NONELECTIVE_RATE = 3;

function rateFor(design: SafeHarborDesign, ratio: number): number {
  if (design === 'nonelective' || design === 'qacaNonelective') return NONELECTIVE_RATE;
  return MATCH_RATE[design](ratio);
}

export function safeHarborCost(
  people: PersonResult[],
  design: SafeHarborDesign,
  { includeHces = false }: SafeHarborOptions = {},
): SafeHarborCost {
  const included = people.filter((person) => includeHces || !person.isHce);
  const payroll = included.reduce((sum, person) => sum + person.person.weight * person.counted.payCounted, 0);
  const cost = included.reduce(
    (sum, person) => sum + person.person.weight * person.counted.payCounted * (rateFor(design, person.ratio) / 100),
    0,
  );
  return { cost: roundToCents(cost), percentOfPayroll: payroll > 0 ? roundToCents((cost / payroll) * 100) : 0 };
}

export const SAFE_HARBOR_DESIGNS: readonly SafeHarborDesign[] = [
  'basic',
  'enhanced',
  'nonelective',
  'qacaMatch',
  'qacaNonelective',
];

export function safeHarborCosts(
  people: PersonResult[],
  options: SafeHarborOptions = {},
): Record<SafeHarborDesign, SafeHarborCost> {
  return Object.fromEntries(
    SAFE_HARBOR_DESIGNS.map((design) => [design, safeHarborCost(people, design, options)]),
  ) as Record<SafeHarborDesign, SafeHarborCost>;
}
