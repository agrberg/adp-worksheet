export { adr, countedAmounts, type CountedAmounts } from './adr.ts';
export { analyze, type Analysis, type PlanStatus } from './analyze.ts';
export { classify, type Classification, type ClassifyInput } from './classify.ts';
export { hceLimit, lowestPassingNhceAdp } from './limit.ts';
export { summarizeTopPaid, type TopPaidSummary } from './topPaid.ts';
export { computeQnec, type QnecResult } from './qnec.ts';
export { computeRefund, type RefundResult, type RefundRow, type RefundRowResult } from './refund.ts';
export { evaluatePlan, type EvaluateOptions, type PersonResult, type PlanResult } from './run.ts';
export {
  SAFE_HARBOR_DESIGNS,
  safeHarborCost,
  safeHarborCosts,
  type SafeHarborCost,
  type SafeHarborOptions,
} from './safeHarbor.ts';
export {
  averageRatio,
  runTest,
  type TestOptions,
  type TestResult,
  type TestStatus,
  type WorksheetLines,
} from './adpTest.ts';
export type {
  HceReason,
  Person,
  PlanSettings,
  PlanYear,
  RatioGroups,
  SafeHarborDesign,
  TopPaidOptions,
  TopPaidRounding,
  WeightedRatio,
  YearLimits,
  YearSource,
} from './types.ts';
export { DEFAULT_PLAN_YEAR, PLAN_YEARS, YEAR_LIMITS, limitsFor } from './years/index.ts';
export {
  illustrateRefundTax,
  TYPICAL_WITHHOLDING_RATE,
  type TaxIllustration,
  type TaxIllustrationInput,
} from './taxIllustration.ts';
