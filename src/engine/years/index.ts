import type { PlanYear } from '../types.ts';

export { YEAR_LIMITS, limitsFor } from 'ledger-tax/retirement/years';

/** A plan year is offered only when its own row and the row of the year before it exist in ledger-tax. */
export const PLAN_YEARS: readonly PlanYear[] = [2027, 2026, 2025, 2024];

export const DEFAULT_PLAN_YEAR: PlanYear = 2026;
