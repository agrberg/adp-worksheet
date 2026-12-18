import { DEFAULT_PLAN_YEAR, limitsFor, type PlanStatus } from '../engine/index.ts';
import { defaultPlanInputs, normalizePlanInputs } from '../state/normalize.ts';
import type { Cohort, PlanInputs } from '../state/types.ts';

export interface Preset {
  id: string;
  title: string;
  /** One sentence. */
  lesson: string;
  /** The outcome that a test locks. */
  expected: PlanStatus;
  inputs: PlanInputs;
}

type CohortSeed = Partial<Cohort> & Pick<Cohort, 'label' | 'headcount' | 'pay' | 'participation' | 'deferral'>;

/** A highly compensated group that defers the most that the plan year allows. */
const MAX_DEFERRAL = {
  deferral: limitsFor(DEFAULT_PLAN_YEAR).electiveDeferralLimit,
  deferralUnit: 'dollars',
} as const;

const cohort = (index: number, seed: CohortSeed): Cohort => ({
  id: `c${index}`,
  priorYearPay: null,
  newHire: false,
  owner: false,
  catchUpEligible: false,
  deferralUnit: 'percent',
  ...seed,
});

const plan = (overrides: Partial<PlanInputs>, seeds: CohortSeed[]): PlanInputs =>
  normalizePlanInputs({ ...defaultPlanInputs(), ...overrides, cohorts: seeds.map((seed, i) => cohort(i, seed)) });

const LOW_PARTICIPATION: CohortSeed[] = [
  { label: 'Support staff', headcount: 60, pay: 42_000, participation: 25, deferral: 4 },
  { label: 'Technicians', headcount: 25, pay: 70_000, participation: 40, deferral: 5 },
  { label: 'Executives', headcount: 6, pay: 260_000, participation: 100, ...MAX_DEFERRAL },
  { label: 'Directors', headcount: 4, pay: 180_000, participation: 100, ...MAX_DEFERRAL },
];

const TOP_PAID_WORKFORCE: CohortSeed[] = [
  { label: 'Senior leaders', headcount: 10, pay: 260_000, participation: 100, ...MAX_DEFERRAL },
  { label: 'Senior engineers', headcount: 30, pay: 180_000, participation: 100, ...MAX_DEFERRAL },
  { label: 'Associates', headcount: 10, pay: 60_000, participation: 50, deferral: 4 },
];

export const PRESETS: readonly Preset[] = [
  {
    id: 'broad-mix',
    title: 'Broad mix, good participation',
    lesson: 'A healthy plan passes with room to spare.',
    expected: 'pass',
    inputs: plan({}, [
      { label: 'Support staff', headcount: 40, pay: 48_000, participation: 80, deferral: 6 },
      { label: 'Technicians', headcount: 30, pay: 85_000, participation: 85, deferral: 7 },
      { label: 'Managers', headcount: 12, pay: 130_000, participation: 90, deferral: 8 },
      { label: 'Executives', headcount: 5, pay: 400_000, participation: 100, ...MAX_DEFERRAL },
      { label: 'Directors', headcount: 4, pay: 300_000, participation: 75, ...MAX_DEFERRAL },
    ]),
  },
  {
    id: 'low-participation',
    title: 'Low participation, no match',
    lesson: 'Employees who do not save count as zero and drag the NHCE average down.',
    expected: 'fail',
    inputs: plan({}, LOW_PARTICIPATION),
  },
  {
    id: 'barbell-low',
    title: 'Barbell, low participation',
    lesson: 'Many low earners and a few high earners still fail when few of the low earners save.',
    expected: 'fail',
    inputs: plan({}, [
      { label: 'Entry level', headcount: 80, pay: 36_000, participation: 20, deferral: 3 },
      { label: 'Mid level', headcount: 12, pay: 95_000, participation: 30, deferral: 4 },
      { label: 'High earners', headcount: 8, pay: 220_000, participation: 100, ...MAX_DEFERRAL },
    ]),
  },
  {
    id: 'barbell-heavy-savers',
    title: 'Barbell, few heavy NHCE savers',
    lesson: 'The average hides low participation: a few heavy savers lift the NHCE ADP.',
    expected: 'pass',
    inputs: plan({}, [
      { label: 'Entry level', headcount: 80, pay: 36_000, participation: 5, deferral: 3 },
      { label: 'Heavy savers', headcount: 10, pay: 150_000, participation: 100, deferral: 14 },
      { label: 'High earners', headcount: 8, pay: 400_000, participation: 40, ...MAX_DEFERRAL },
    ]),
  },
  {
    id: 'top-paid-on',
    title: 'Mostly high earners, top-paid election on',
    lesson: 'The election counts only the top 20% by pay as HCEs, so the HCE group shrinks.',
    expected: 'pass',
    inputs: plan({ topPaidGroup: true }, TOP_PAID_WORKFORCE),
  },
  {
    id: 'top-paid-off',
    title: 'Same workforce, election off',
    lesson: 'Everyone above the pay threshold is an HCE, so the same workforce fails.',
    expected: 'fail',
    inputs: plan({ topPaidGroup: false }, TOP_PAID_WORKFORCE),
  },
  {
    id: 'safe-harbor',
    title: 'Safe harbor on',
    lesson: 'The test is skipped, and the employer cost shows.',
    expected: 'exempt',
    inputs: plan({ safeHarbor: 'basic' }, LOW_PARTICIPATION),
  },
  {
    id: 'all-hces',
    title: 'All HCEs',
    lesson: 'With no NHCEs the plan is deemed to pass.',
    expected: 'deemed-pass',
    inputs: plan({}, [
      { label: 'Owners', headcount: 3, pay: 150_000, owner: true, participation: 100, ...MAX_DEFERRAL },
    ]),
  },
];

export const DEFAULT_PRESET = PRESETS[0];
