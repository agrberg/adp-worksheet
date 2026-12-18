import { normalizePlanInputs } from './normalize.ts';
import type { PlanInputs } from './types.ts';

export const PLAN_KEY = 'adp-worksheet:plan:v1';

export function loadPlanInputs(storage?: Pick<Storage, 'getItem'>): PlanInputs | null {
  try {
    const text = (storage ?? window.localStorage).getItem(PLAN_KEY);
    return text === null ? null : normalizePlanInputs(JSON.parse(text));
  } catch {
    return null;
  }
}

export function savePlanInputs(inputs: PlanInputs, storage: Pick<Storage, 'setItem'> = window.localStorage): void {
  try {
    storage.setItem(PLAN_KEY, JSON.stringify(inputs));
  } catch {
    // Storage can be full or blocked. The page still works without it.
  }
}
