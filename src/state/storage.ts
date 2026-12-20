import { normalizePlanInputs } from './normalize.ts';
import type { PlanInputs } from './types.ts';

export const PLAN_KEY = 'adp-worksheet:plan:v1';
const PROBE_KEY = 'adp-worksheet:probe';

export function loadPlanInputs(storage?: Pick<Storage, 'getItem'>): PlanInputs | null {
  try {
    const text = (storage ?? window.localStorage).getItem(PLAN_KEY);
    return text === null ? null : normalizePlanInputs(JSON.parse(text));
  } catch {
    return null;
  }
}

export function savePlanInputs(inputs: PlanInputs, storage?: Pick<Storage, 'setItem'>): void {
  try {
    (storage ?? window.localStorage).setItem(PLAN_KEY, JSON.stringify(normalizePlanInputs(inputs)));
  } catch {
    // Storage can be full or blocked. The page still works without it.
  }
}

export function clearPlanInputs(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    (storage ?? window.localStorage).removeItem(PLAN_KEY);
  } catch {
    // Storage can be blocked. There is then nothing to clear.
  }
}

/** False when the browser blocks site storage, so that nothing the page saves survives a reload. */
export function canStore(storage?: Pick<Storage, 'setItem' | 'removeItem'>): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(PROBE_KEY, '1');
    target.removeItem(PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}
