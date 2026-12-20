import type { PlanYear, YearLimits } from '../types.ts';
import { LIMITS_2027 } from './2027.ts';
import { LIMITS_2026 } from './2026.ts';
import { LIMITS_2025 } from './2025.ts';
import { LIMITS_2024 } from './2024.ts';
import { LIMITS_2023 } from './2023.ts';

/** Newest first. */
export const YEAR_LIMITS: readonly YearLimits[] = [LIMITS_2027, LIMITS_2026, LIMITS_2025, LIMITS_2024, LIMITS_2023];

/** A plan year is offered only when its own row and the row of the year before it exist. */
export const PLAN_YEARS: readonly PlanYear[] = [2027, 2026, 2025, 2024];

export const DEFAULT_PLAN_YEAR: PlanYear = 2026;

export function limitsFor(year: number): YearLimits {
  const limits = YEAR_LIMITS.find((row) => row.year === year);
  if (!limits) throw new RangeError(`No limits for year ${year}`);
  return limits;
}
