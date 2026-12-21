import { describe, expect, test, vi } from 'vitest';
import { limitsFor } from '../engine/index.ts';
import { PRESETS } from '../presets/index.ts';
import { defaultPlanInputs } from './normalize.ts';
import {
  PERSONAL_KEY,
  clearPersonalInputs,
  defaultPersonalInputs,
  loadPersonalInputs,
  normalizePersonalInputs,
  savePersonalInputs,
  withMe,
  youCohort,
  type PersonalInputs,
} from './personal.ts';
import { PLAN_KEY, savePlanInputs } from './storage.ts';
import { SHARE_KEYS, decodePersonalInputs, decodePlanInputs, encodePlanInputs } from './shareLink.ts';
import { analyzeWorkforce } from './toPeople.ts';
import { evaluateYou } from './you.ts';

const broadMix = PRESETS[0].inputs;
const lowParticipation = PRESETS[1].inputs;
const me = (overrides: Partial<PersonalInputs> = {}): PersonalInputs => ({
  ...defaultPersonalInputs(),
  yourPay: 60_000,
  yourDeferral: 6,
  ...overrides,
});

const weightedSum = (group: { ratio: number; weight: number }[]) =>
  group.reduce((sum, row) => sum + row.ratio * row.weight, 0);
const weight = (group: { weight: number }[]) => group.reduce((sum, row) => sum + row.weight, 0);
const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

describe('normalizePersonalInputs', () => {
  test('a new hire saved before the field was renamed is still a new hire, and a missing flag is not', () => {
    expect(normalizePersonalInputs({ yourNewHire: true }).yourNewHire).toBe(true);
    expect(normalizePersonalInputs({ yourNewHire: true }).yourNewHire).toBe(true);
    expect(normalizePersonalInputs({ yourNewHire: false }).yourNewHire).toBe(false);
    expect(normalizePersonalInputs({}).yourNewHire).toBe(false);
  });

  test.each([null, undefined, 7, 'x', []])('returns the defaults for %j', (raw) => {
    expect(normalizePersonalInputs(raw)).toEqual(defaultPersonalInputs());
  });

  test('repairs bad values', () => {
    const result = normalizePersonalInputs({
      yourPay: -5,
      yourFedRate: 99,
      yourStateRate: 500,
      yourRothShare: 250,
      includeMe: 'no',
    });
    expect(result).toMatchObject({
      yourPay: 0,
      yourFedRate: 22,
      yourStateTaxedDeferral: false,
      yourStateRate: 20,
      yourRothShare: 100,
      includeMe: true,
    });
  });
});

describe('storage', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    };
  };

  test('round trips under its own key, and clearing removes it', () => {
    const storage = memory();
    savePersonalInputs(me(), storage);
    expect([...storage.data.keys()]).toEqual([PERSONAL_KEY]);
    expect(loadPersonalInputs(storage)).toEqual(me());
    clearPersonalInputs(storage);
    expect(loadPersonalInputs(storage)).toEqual(defaultPersonalInputs());
    expect(storage.data.size).toBe(0);
  });

  test('a browser that blocks site data does not break the default storage', () => {
    vi.stubGlobal(
      'window',
      Object.defineProperty({}, 'localStorage', {
        get: () => {
          throw new DOMException('blocked', 'SecurityError');
        },
      }),
    );
    try {
      expect(loadPersonalInputs()).toEqual(defaultPersonalInputs());
      expect(() => savePersonalInputs(me())).not.toThrow();
      expect(() => clearPersonalInputs()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('plan storage and the plan-only share link never hold a personal value', () => {
    const storage = memory();
    const plan = { ...broadMix, ...me({ yourPay: 123_457 }) };
    savePlanInputs(plan, storage);
    savePersonalInputs(me({ yourPay: 123_457 }), storage);
    expect(storage.data.get(PLAN_KEY)).not.toContain('123457');
    expect(storage.data.get(PLAN_KEY)).not.toContain('yourPay');
    expect(encodePlanInputs(withMe(broadMix, me({ yourPay: 123_457 })))).not.toContain('123457');
  });
});

describe('withMe', () => {
  test('adds one row at the end', () => {
    const result = withMe(broadMix, me());
    expect(result.cohorts).toHaveLength(broadMix.cohorts.length + 1);
    expect(result.cohorts.at(-1)).toEqual(youCohort(me()));
  });

  test.each([
    ['the switch is off', () => withMe(broadMix, me({ includeMe: false }))],
    ['no pay is entered', () => withMe(broadMix, me({ yourPay: 0 }))],
    ['the plan is in quick-check mode', () => withMe({ ...broadMix, mode: 'quick' }, me())],
  ])('leaves the plan unchanged when %s', (_name, run) => {
    expect(run().cohorts).toHaveLength(broadMix.cohorts.length);
  });

  test('an NHCE row moves the NHCE average by the amount the math predicts, and leaves the HCE average alone', () => {
    const before = analyzeWorkforce(broadMix).analysis;
    const after = analyzeWorkforce(withMe(broadMix, me())).analysis;
    const { nhce } = before.evaluation.groups;
    const predicted = round2((weightedSum(nhce) + 6) / (weight(nhce) + 1));
    expect(after.test?.lines?.line1).toBe(predicted);
    expect(after.test?.hceAdp).toBe(before.test?.hceAdp);
  });

  test('an HCE row moves the HCE average by the amount the math predicts, and leaves the NHCE average alone', () => {
    const personal = me({ yourPay: 200_000, yourDeferral: 10 });
    const before = analyzeWorkforce(broadMix).analysis;
    const after = analyzeWorkforce(withMe(broadMix, personal)).analysis;
    const { hce } = before.evaluation.groups;
    expect(after.test?.hceAdp).toBe(round2((weightedSum(hce) + 10) / (weight(hce) + 1)));
    expect(after.test?.lines?.line1).toBe(before.test?.lines?.line1);
  });
});

describe('evaluateYou', () => {
  test('the example workforce that gives a plan context follows the plan year', () => {
    const empty = { ...defaultPlanInputs(), planYear: 2027 as const, cohorts: [] };
    const result = evaluateYou(empty, me({ yourPay: 50_000 }))!;
    const deferrals = result.analysis.evaluation.people
      .filter((person) => person.isHce && person.person.deferral > 0)
      .map((person) => person.person.deferral);
    expect(deferrals.length).toBeGreaterThan(0);
    expect(new Set(deferrals)).toEqual(new Set([limitsFor(2027).electiveDeferralLimit]));
  });

  test('returns null until a pay is entered', () => {
    expect(evaluateYou(broadMix, me({ yourPay: 0 }))).toBeNull();
  });

  test('an owner is an HCE at any pay, with the owner reason', () => {
    const result = evaluateYou(broadMix, me({ yourOwner: true, yourPay: 30_000 }))!;
    expect(result.kind).toBe('hce');
    expect(result.reasons).toEqual(['owner']);
  });

  test('last year pay at the threshold is an NHCE, and one dollar above it is an HCE', () => {
    const threshold = 160_000;
    const atThreshold = evaluateYou(broadMix, me({ yourPay: 200_000, yourPriorPay: threshold }))!;
    const above = evaluateYou(broadMix, me({ yourPay: 200_000, yourPriorPay: threshold + 1 }))!;
    expect([atThreshold.kind, atThreshold.reasons]).toEqual(['nhce', ['pay-not-above-threshold']]);
    expect([above.kind, above.reasons]).toEqual(['hce', ['pay-above-threshold']]);
  });

  test('no pay last year makes a high earner an NHCE', () => {
    const result = evaluateYou(broadMix, me({ yourPay: 300_000, yourNewHire: true }))!;
    expect([result.kind, result.reasons]).toEqual(['nhce', ['no-pay-last-year']]);
  });

  test('the top-paid election names itself as the reason when pay is above the threshold but not in the top 20%', () => {
    const plan = { ...PRESETS[4].inputs };
    const result = evaluateYou(plan, me({ yourPay: 170_000, yourDeferral: 4 }))!;
    expect(result.kind).toBe('nhce');
    expect(result.reasons).toContain('not-in-top-paid-group');
  });

  test('caps show when pay and deferral pass the limits', () => {
    const result = evaluateYou(broadMix, me({ yourPay: 500_000, yourDeferral: 40_000, yourDeferralUnit: 'dollars' }))!;
    expect(result).toMatchObject({
      payCapped: true,
      deferralCapped: true,
      payCounted: 360_000,
      deferralCounted: 24_500,
    });
    expect(evaluateYou(broadMix, me())).toMatchObject({ payCapped: false, deferralCapped: false });
  });

  test('an HCE in a failing plan has a refund, and an NHCE in the same plan has none', () => {
    const hce = evaluateYou(lowParticipation, me({ yourPay: 250_000, yourDeferral: 9 }))!;
    const nhce = evaluateYou(lowParticipation, me({ yourPay: 40_000, yourDeferral: 9 }))!;
    expect(hce.analysis.status).toBe('fail');
    expect(hce.refundEach).toBeGreaterThan(0);
    expect(nhce.refundEach).toBe(0);
  });

  test('an HCE in a passing plan has no refund', () => {
    const result = evaluateYou(broadMix, me({ yourPay: 250_000, yourDeferral: 3 }))!;
    expect(result.kind).toBe('hce');
    expect(result.analysis.status).toBe('pass');
    expect(result.refundEach).toBe(0);
  });

  test('an empty workforce and quick-check mode fall back to the example workforce', () => {
    expect(evaluateYou({ ...broadMix, cohorts: [] }, me())!.usedExampleWorkforce).toBe(true);
    expect(evaluateYou({ ...broadMix, mode: 'quick' }, me())!.usedExampleWorkforce).toBe(true);
    expect(evaluateYou(broadMix, me())!.usedExampleWorkforce).toBe(false);
  });

  test('the NHCE averages with and without you differ only when you are an NHCE', () => {
    const nhce = evaluateYou(broadMix, me())!;
    expect(nhce.nhceAdpWith).not.toBe(nhce.nhceAdpWithout);
    const hce = evaluateYou(broadMix, me({ yourOwner: true }))!;
    expect(hce.nhceAdpWith).toBe(hce.nhceAdpWithout);
  });
});

describe('the share link with Part V', () => {
  test('round trips every personal field, and a plan-only link has none', () => {
    const mine = me({
      yourPay: 123_456,
      yourPriorPay: 98_000,
      yourNewHire: false,
      yourOwner: true,
      yourCatchUpEligible: true,
      yourDeferral: 9_000,
      yourDeferralUnit: 'dollars',
      yourFedRate: 32,
      yourStateRate: 3.07,
      yourRothShare: 40,
      yourStateTaxedDeferral: true,
      includeMe: false,
    });
    const link = encodePlanInputs(broadMix, mine);
    expect(decodePersonalInputs(link)).toEqual(mine);
    expect(decodePlanInputs(link)).toEqual(broadMix);
    expect(decodePersonalInputs(encodePlanInputs(broadMix))).toBeNull();
  });

  test('every key in a full link is a known key', () => {
    const keys = [
      ...new Set(new URLSearchParams(encodePlanInputs(broadMix, me({ yourPay: 1, yourOwner: true }))).keys()),
    ];
    expect(keys.every((key) => (SHARE_KEYS as readonly string[]).includes(key))).toBe(true);
  });
});
