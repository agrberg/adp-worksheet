import { PLAN_YEARS } from '../engine/index.ts';
import { normalizePlanInputs } from './normalize.ts';
import { defaultPersonalInputs, normalizePersonalInputs, type PersonalInputs } from './personal.ts';
import type { Cohort, PlanInputs } from './types.ts';

const SHARE_VERSION = '1';
const FIELD_SEPARATOR = '~';
const COHORT_FIELDS = 8;

/** Part V values. They go into a link only when the person copies the link that includes Part V. */
const PERSONAL_KEYS = {
  up: 'yourPay',
  uq: 'yourPriorPay',
  uh: 'yourNotEmployed',
  uo: 'yourOwner',
  ua: 'yourCatchUpEligible',
  ud: 'yourDeferral',
  ut: 'yourDeferralUnit',
  uf: 'yourFedRate',
  us: 'yourStateRate',
  ur: 'yourRothShare',
  ux: 'yourStateTaxedDeferral',
  ui: 'includeMe',
} as const satisfies Record<string, keyof PersonalInputs>;

/** The only keys that a link can hold. `u` marks a link that includes Part V. */
export const SHARE_KEYS = [
  'v',
  'y',
  'tp',
  'sh',
  'er',
  'm',
  'qh',
  'qn',
  'c',
  'u',
  ...Object.keys(PERSONAL_KEYS),
] as const;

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

/** Encodes Part I and Part II, and Part V only when `personal` is given. */
export function encodePlanInputs(rawInputs: PlanInputs, personal?: PersonalInputs): string {
  const inputs = normalizePlanInputs(rawInputs);
  const params = new URLSearchParams();
  params.set('v', SHARE_VERSION);
  params.set('y', String(inputs.planYear));
  if (inputs.topPaidGroup) params.set('tp', '1');
  if (inputs.safeHarbor !== 'none') params.set('sh', inputs.safeHarbor);
  if (inputs.earningsRate !== 0) params.set('er', String(inputs.earningsRate));
  params.set('m', inputs.mode === 'quick' ? 'q' : 'w');
  if (inputs.mode === 'quick') {
    params.set('qh', String(inputs.quickHceAdp));
    params.set('qn', String(inputs.quickNhceAdp));
  }
  for (const cohort of inputs.cohorts) params.append('c', encodeCohort(cohort));
  if (personal) {
    const mine = normalizePersonalInputs(personal);
    const defaults = defaultPersonalInputs();
    params.set('u', '1');
    for (const [key, field] of Object.entries(PERSONAL_KEYS)) {
      const value = mine[field];
      if (value === defaults[field] || value === null) continue;
      params.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
    }
  }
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
    mode: params.get('m') === 'q' ? 'quick' : 'workforce',
    quickHceAdp: params.get('qh') ?? 0,
    quickNhceAdp: params.get('qn') ?? 0,
    cohorts: params.getAll('c').map(decodeCohort),
  });
}

/** Returns `null` for a link without Part V, so opening such a link leaves a person's own Part V alone. */
export function decodePersonalInputs(text: string): PersonalInputs | null {
  const params = new URLSearchParams(text.startsWith('#') ? text.slice(1) : text);
  if (params.get('v') !== SHARE_VERSION || params.get('u') !== '1') return null;
  const raw: Record<string, unknown> = { ...defaultPersonalInputs() };
  for (const [key, field] of Object.entries(PERSONAL_KEYS)) {
    const value = params.get(key);
    if (value === null) continue;
    raw[field] = typeof defaultPersonalInputs()[field] === 'boolean' ? value === '1' : value;
  }
  return normalizePersonalInputs(raw);
}
