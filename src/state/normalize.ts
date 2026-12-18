import { DEFAULT_PLAN_YEAR, PLAN_YEARS, SAFE_HARBOR_DESIGNS, type PlanYear } from '../engine/index.ts';
import type { Cohort, DeferralUnit, InputMode, PlanInputs } from './types.ts';

export const MAX_COHORTS = 20;
/** The id of the row that Part V adds. It belongs to one person and never goes into stored or shared inputs. */
export const YOU_ID = 'you';
const MAX_HEADCOUNT = 1_000_000;
const MAX_MONEY = 10_000_000;
export const MAX_LABEL = 40;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

const roundTo = (value: number, places: number): number => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const asBoolean = (value: unknown): boolean => value === true || value === 'true' || value === 1 || value === '1';

export function normalizeCohort(raw: unknown, index: number): Cohort {
  const row = isRecord(raw) ? raw : {};
  const unit: DeferralUnit = row.deferralUnit === 'dollars' ? 'dollars' : 'percent';
  const priorYearPay =
    row.priorYearPay === null || row.priorYearPay === undefined || row.priorYearPay === ''
      ? null
      : roundTo(clampNumber(row.priorYearPay, 0, MAX_MONEY, 0), 0);
  const pay = roundTo(clampNumber(row.pay, 0, MAX_MONEY, 0), 0);
  return {
    id: typeof row.id === 'string' && row.id !== '' ? row.id.slice(0, 40) : `c${index}`,
    label: typeof row.label === 'string' ? row.label.slice(0, MAX_LABEL) : '',
    headcount: Math.round(clampNumber(row.headcount, 0, MAX_HEADCOUNT, 1)),
    pay,
    priorYearPay,
    newHire: asBoolean(row.newHire),
    owner: asBoolean(row.owner),
    catchUpEligible: asBoolean(row.catchUpEligible),
    participation: roundTo(clampNumber(row.participation, 0, 100, 100), 2),
    deferral:
      unit === 'percent'
        ? roundTo(clampNumber(row.deferral, 0, 100, 0), 2)
        : roundTo(clampNumber(row.deferral, 0, pay, 0), 0),
    deferralUnit: unit,
  };
}

export function defaultPlanInputs(): PlanInputs {
  return {
    planYear: DEFAULT_PLAN_YEAR,
    topPaidGroup: false,
    safeHarbor: 'none',
    earningsRate: 0,
    rothShare: 0,
    mode: 'workforce',
    cohorts: [],
    quickHceAdp: 0,
    quickNhceAdp: 0,
  };
}

/** The one sanitizer for storage, share links, and presets. It never throws and always returns a valid value. */
export function normalizePlanInputs(raw: unknown): PlanInputs {
  const defaults = defaultPlanInputs();
  if (!isRecord(raw)) return defaults;
  const planYear = PLAN_YEARS.find((year) => year === Number(raw.planYear)) ?? defaults.planYear;
  const safeHarbor = SAFE_HARBOR_DESIGNS.find((design) => design === raw.safeHarbor) ?? 'none';
  const mode: InputMode = raw.mode === 'quick' ? 'quick' : 'workforce';
  const rows = Array.isArray(raw.cohorts) ? raw.cohorts.slice(0, MAX_COHORTS) : [];
  return {
    planYear: planYear as PlanYear,
    topPaidGroup: asBoolean(raw.topPaidGroup),
    safeHarbor,
    earningsRate: roundTo(clampNumber(raw.earningsRate, -50, 50, 0), 2),
    rothShare: roundTo(clampNumber(raw.rothShare, 0, 100, 0), 2),
    mode,
    cohorts: rows.map(normalizeCohort).filter((cohort) => cohort.id !== YOU_ID),
    quickHceAdp: roundTo(clampNumber(raw.quickHceAdp, 0, 100, 0), 2),
    quickNhceAdp: roundTo(clampNumber(raw.quickNhceAdp, 0, 100, 0), 2),
  };
}

/** Changes the unit of a deferral and converts the number, so that the same dollars stay the same dollars. */
export function withDeferralUnit(cohort: Cohort, unit: DeferralUnit): Cohort {
  if (unit === cohort.deferralUnit) return cohort;
  const deferral =
    unit === 'dollars'
      ? roundTo((cohort.pay * cohort.deferral) / 100, 0)
      : cohort.pay > 0
        ? roundTo(Math.min(100, (cohort.deferral / cohort.pay) * 100), 2)
        : 0;
  return { ...cohort, deferral, deferralUnit: unit };
}
