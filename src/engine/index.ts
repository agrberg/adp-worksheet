export { adr, countedAmounts, type CountedAmounts } from './adr.ts';
export { classify, type Classification, type ClassifyInput } from './classify.ts';
export { hceLimit, lowestPassingNhceAdp } from './limit.ts';
export { evaluatePlan, type PersonResult, type PlanResult } from './run.ts';
export {
  averageRatio,
  runTest,
  type TestOptions,
  type TestResult,
  type TestStatus,
  type WorksheetLines,
} from './adpTest.ts';
export type { HceReason, Person, PlanYear, RatioGroups, WeightedRatio, YearLimits, YearSource } from './types.ts';
export { DEFAULT_PLAN_YEAR, PLAN_YEARS, YEAR_LIMITS, limitsFor } from './years/index.ts';
