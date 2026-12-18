import { PLAN_YEARS } from '../engine/index.ts';
import { normalizePlanInputs } from './normalize.ts';
import type { Cohort, PlanInputs } from './types.ts';

const SHARE_VERSION = '1';
const FIELD_SEPARATOR = '~';
const COHORT_FIELDS = 8;

/** The only keys that a link can hold. Part V has no alias on purpose. */
export const SHARE_KEYS = ['v', 'y', 'tp', 'sh', 'er', 'rs', 'm', 'qh', 'qn', 'c'] as const;

const FLAGS = { n: 'newHire', o: 'owner', c: 'catchUpEligible' } as const;

// encodeURIComponent keeps '~', which separates the fields.
const encodeLabel = (label: string): string => encodeURIComponent(label).replaceAll('~', '%7E');

function encodeCohort(cohort: Cohort): string {
  const flags = Object.entries(FLAGS)
    .filter(([, field]) => cohort[field])
    .map(([letter]) => letter)
    .join('');
  return [
    encodeLabel(cohort.label),
    cohort.headcount,
    cohort.pay,
    cohort.priorYearPay ?? '',
    flags,
    cohort.participation,
    cohort.deferral,
    cohort.deferralUnit === 'dollars' ? 'd' : 'p',
  ].join(FIELD_SEPARATOR);
}

function decodeCohort(text: string, index: number): Record<string, unknown> {
  const [label = '', headcount, pay, prior, flags = '', participation, deferral, unit] = text.split(FIELD_SEPARATOR);
  let decodedLabel = '';
  try {
    decodedLabel = decodeURIComponent(label);
  } catch {
    decodedLabel = '';
  }
  return {
    id: `c${index}`,
    label: decodedLabel,
    headcount,
    pay,
    priorYearPay: prior === '' || prior === undefined ? null : prior,
    ...Object.fromEntries(Object.entries(FLAGS).map(([letter, field]) => [field, flags.includes(letter)])),
    participation,
    deferral,
    deferralUnit: unit === 'd' ? 'dollars' : 'percent',
  };
}

/** Encodes Part I and Part II. The type of the argument keeps Part V out. */
export function encodePlanInputs(rawInputs: PlanInputs): string {
  const inputs = normalizePlanInputs(rawInputs);
  const params = new URLSearchParams();
  params.set('v', SHARE_VERSION);
  params.set('y', String(inputs.planYear));
  if (inputs.topPaidGroup) params.set('tp', '1');
  if (inputs.safeHarbor !== 'none') params.set('sh', inputs.safeHarbor);
  if (inputs.earningsRate !== 0) params.set('er', String(inputs.earningsRate));
  if (inputs.rothShare !== 0) params.set('rs', String(inputs.rothShare));
  params.set('m', inputs.mode === 'quick' ? 'q' : 'w');
  if (inputs.mode === 'quick') {
    params.set('qh', String(inputs.quickHceAdp));
    params.set('qn', String(inputs.quickNhceAdp));
  }
  for (const cohort of inputs.cohorts) params.append('c', encodeCohort(cohort));
  return params.toString();
}

/** Returns `null` when the version marker, the plan year, or a group is missing or unknown, so that the Form says so. */
export function decodePlanInputs(text: string): PlanInputs | null {
  const params = new URLSearchParams(text.startsWith('#') ? text.slice(1) : text);
  if (params.get('v') !== SHARE_VERSION) return null;
  if (!PLAN_YEARS.some((year) => String(year) === params.get('y'))) return null;
  if (params.getAll('c').some((cohort) => cohort.split(FIELD_SEPARATOR).length !== COHORT_FIELDS)) return null;
  return normalizePlanInputs({
    planYear: params.get('y'),
    topPaidGroup: params.get('tp') === '1',
    safeHarbor: params.get('sh') ?? 'none',
    earningsRate: params.get('er') ?? 0,
    rothShare: params.get('rs') ?? 0,
    mode: params.get('m') === 'q' ? 'quick' : 'workforce',
    quickHceAdp: params.get('qh') ?? 0,
    quickNhceAdp: params.get('qn') ?? 0,
    cohorts: params.getAll('c').map(decodeCohort),
  });
}
