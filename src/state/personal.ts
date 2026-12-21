import { YOU_ID, normalizeCohort } from './normalize.ts';
import type { Cohort, DeferralUnit, PlanInputs } from './types.ts';

/** Part V. It is never written into the plan storage key. A share link holds it only when the person copies the full link. */
export interface PersonalInputs {
  yourPay: number;
  /** `null` means the same as `yourPay`. */
  yourPriorPay: number | null;
  yourNewHire: boolean;
  yourOwner: boolean;
  yourCatchUpEligible: boolean;
  yourDeferral: number;
  yourDeferralUnit: DeferralUnit;
  /** Percent. One of the federal bracket rates. */
  yourFedRate: number;
  /** Percent. The marginal rate of the state on the refund. Zero for none. */
  yourStateRate: number;
  /** Percent of your deferrals that are Roth. It changes only the tax on your own refund. */
  yourRothShare: number;
  /** The state taxed the deferral when it was made, as Pennsylvania does. */
  yourStateTaxedDeferral: boolean;
  includeMe: boolean;
}

export const FEDERAL_RATES = [10, 12, 22, 24, 32, 35, 37] as const;
export const PERSONAL_KEY = 'adp-worksheet:personal:v1';
export { YOU_ID };

export const defaultPersonalInputs = (): PersonalInputs => ({
  yourPay: 0,
  yourPriorPay: null,
  yourNewHire: false,
  yourOwner: false,
  yourCatchUpEligible: false,
  yourDeferral: 0,
  yourDeferralUnit: 'percent',
  yourFedRate: 22,
  yourStateRate: 0,
  yourRothShare: 0,
  yourStateTaxedDeferral: false,
  includeMe: true,
});

export function normalizePersonalInputs(raw: unknown): PersonalInputs {
  const defaults = defaultPersonalInputs();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return defaults;
  const row = raw as Record<string, unknown>;
  const as = row.yourDeferralUnit === 'dollars' ? 'dollars' : 'percent';
  // The cohort sanitizer already clamps pay, prior pay, and deferral in the same way.
  const cohort = normalizeCohort(
    { pay: row.yourPay, priorYearPay: row.yourPriorPay, deferral: row.yourDeferral, deferralUnit: as },
    0,
  );
  const fedRate = Number(row.yourFedRate);
  const stateRate = Number(row.yourStateRate);
  const rothShare = Number(row.yourRothShare);
  return {
    yourPay: cohort.pay,
    yourPriorPay: cohort.priorYearPay,
    // yourNotEmployed is the name stored before the field was reframed as a positive.
    yourNewHire: row.yourNewHire === true || row.yourNotEmployed === true,
    yourOwner: row.yourOwner === true,
    yourCatchUpEligible: row.yourCatchUpEligible === true,
    yourDeferral: cohort.deferral,
    yourDeferralUnit: as,
    yourFedRate: (FEDERAL_RATES as readonly number[]).includes(fedRate) ? fedRate : defaults.yourFedRate,
    yourStateRate: Number.isFinite(stateRate) ? Math.min(20, Math.max(0, Math.round(stateRate * 100) / 100)) : 0,
    yourRothShare: Number.isFinite(rothShare) ? Math.min(100, Math.max(0, Math.round(rothShare * 100) / 100)) : 0,
    yourStateTaxedDeferral: row.yourStateTaxedDeferral === true,
    includeMe: row.includeMe !== false,
  };
}

export function loadPersonalInputs(storage?: Pick<Storage, 'getItem'>): PersonalInputs {
  try {
    const text = (storage ?? window.localStorage).getItem(PERSONAL_KEY);
    return text === null ? defaultPersonalInputs() : normalizePersonalInputs(JSON.parse(text));
  } catch {
    return defaultPersonalInputs();
  }
}

export function savePersonalInputs(inputs: PersonalInputs, storage?: Pick<Storage, 'setItem'>): void {
  try {
    (storage ?? window.localStorage).setItem(PERSONAL_KEY, JSON.stringify(inputs));
  } catch {
    // Storage can be full or blocked. The page still works without it.
  }
}

export function clearPersonalInputs(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    (storage ?? window.localStorage).removeItem(PERSONAL_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}

/** The person as one extra row of the workforce. */
export function youCohort(personal: PersonalInputs): Cohort {
  return {
    id: YOU_ID,
    label: 'You',
    headcount: 1,
    pay: personal.yourPay,
    priorYearPay: personal.yourPriorPay,
    newHire: personal.yourNewHire,
    owner: personal.yourOwner,
    catchUpEligible: personal.yourCatchUpEligible,
    participation: 100,
    deferral: personal.yourDeferral,
    deferralUnit: personal.yourDeferralUnit,
  };
}

/** Adds the "You" row when the switch is on and a pay is entered. Quick-check mode has no rows to add to. */
export function withMe(inputs: PlanInputs, personal: PersonalInputs): PlanInputs {
  if (!personal.includeMe || personal.yourPay <= 0 || inputs.mode !== 'workforce') return inputs;
  return { ...inputs, cohorts: [...inputs.cohorts, youCohort(personal)] };
}
