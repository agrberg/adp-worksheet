import { describe, expect, test, vi } from 'vitest';
import { limitsFor } from '../engine/index.ts';
import { PRESETS } from '../presets/index.ts';
import { NHCE_DEFAULT_PERCENT, withDeferralDefault, withPlanYear } from './deferralDefault.ts';
import { MAX_COHORTS, defaultPlanInputs, normalizePlanInputs, withDeferralUnit } from './normalize.ts';
import { SHARE_KEYS, decodePlanInputs, encodePlanInputs } from './shareLink.ts';
import { PLAN_KEY, canStore, clearPlanInputs, loadPlanInputs, savePlanInputs } from './storage.ts';
import { analyzeWorkforce, planSettings, refundByCohort, toPeople } from './toPeople.ts';
import type { Cohort, PlanInputs } from './types.ts';

const cohort = (overrides: Partial<Cohort> = {}): Cohort => ({
  id: 'c0',
  label: 'Staff',
  headcount: 10,
  pay: 50_000,
  priorYearPay: null,
  newHire: false,
  owner: false,
  catchUpEligible: false,
  participation: 100,
  deferral: 5,
  deferralUnit: 'percent',
  ...overrides,
});

describe('normalizePlanInputs', () => {
  test.each([null, undefined, 'text', 42, [], true])('returns the defaults for %j', (raw) => {
    expect(normalizePlanInputs(raw)).toEqual(defaultPlanInputs());
  });

  describe('a link that this version cannot read in full', () => {
    const link = encodePlanInputs(PRESETS[2].inputs);
    const first = link.split('&').find((part) => part.startsWith('c='))!;

    test('a cohort with missing fields is refused, not loaded with defaults', () => {
      expect(decodePlanInputs(link)).not.toBeNull();
      expect(decodePlanInputs(link.replace(first, 'c=Staff~10~50000'))).toBeNull();
    });

    test('an unknown plan year is refused, not replaced by the default year', () => {
      expect(decodePlanInputs(link.replace(/y=\d+/, 'y=2099'))).toBeNull();
      expect(decodePlanInputs(link.replace(/y=\d+&/, ''))).toBeNull();
    });
  });

  test('repairs bad types and clamps ranges', () => {
    const result = normalizePlanInputs({
      planYear: 1999,
      safeHarbor: 'bogus',
      earningsRate: 900,
      mode: 'other',
      cohorts: [{ headcount: -4, pay: 'abc', participation: 250, deferral: Infinity, deferralUnit: 'x' }, 'junk', null],
    });
    expect(result.planYear).toBe(2026);
    expect(result.safeHarbor).toBe('none');
    expect(result.earningsRate).toBe(50);
    expect(result.mode).toBe('workforce');
    expect(result.cohorts).toHaveLength(3);
    expect(result.cohorts[0]).toMatchObject({
      headcount: 0,
      pay: 0,
      participation: 100,
      deferral: 0,
      deferralUnit: 'percent',
    });
  });

  test('caps a deferral in dollars at the pay of the row', () => {
    const [row] = normalizePlanInputs({
      cohorts: [{ pay: 1_000, deferral: 23_000, deferralUnit: 'dollars' }],
    }).cohorts;
    expect(row.deferral).toBe(1_000);
  });

  test('keeps at most MAX_COHORTS rows', () => {
    expect(normalizePlanInputs({ cohorts: Array.from({ length: 50 }, () => ({})) }).cohorts).toHaveLength(MAX_COHORTS);
  });

  test('treats a blank prior-year pay as the same as pay, and keeps a real value', () => {
    const [blank, real] = normalizePlanInputs({ cohorts: [{ priorYearPay: '' }, { priorYearPay: 90_000.4 }] }).cohorts;
    expect(blank.priorYearPay).toBeNull();
    expect(real.priorYearPay).toBe(90_000);
  });
});

describe('share link', () => {
  test.each(PRESETS)('round trips preset $id', (preset) => {
    expect(decodePlanInputs(encodePlanInputs(preset.inputs))).toEqual(preset.inputs);
  });

  test('round trips every field, including each flag, both units, and the quick check values', () => {
    const inputs = normalizePlanInputs({
      planYear: 2027,
      topPaidGroup: true,
      safeHarbor: 'qacaMatch',
      earningsRate: 4.5,
      mode: 'quick',
      quickHceAdp: 6.25,
      quickNhceAdp: 3.5,
      cohorts: [
        cohort({ newHire: true, owner: true, catchUpEligible: true, priorYearPay: 41_000, participation: 62.5 }),
        cohort({ id: 'c1', deferral: 6_000, deferralUnit: 'dollars', pay: 90_000 }),
      ],
    });
    expect(decodePlanInputs(encodePlanInputs(inputs))).toEqual(inputs);
    for (const flag of ['newHire', 'owner', 'catchUpEligible'] as const) {
      const only = normalizePlanInputs({ cohorts: [cohort({ [flag]: true })] });
      expect(decodePlanInputs(encodePlanInputs(only))?.cohorts[0]).toMatchObject({
        newHire: false,
        owner: false,
        catchUpEligible: false,
        [flag]: true,
      });
    }
  });

  test('reads the flag letters of a link that was shared earlier', () => {
    const cohorts = decodePlanInputs('v=1&y=2026&c=Staff~1~50000~~nco~100~5~p&c=Lead~1~90000~~~100~6000~d')?.cohorts;
    expect(cohorts?.[0]).toMatchObject({ newHire: true, owner: true, catchUpEligible: true, deferralUnit: 'percent' });
    expect(cohorts?.[1]).toMatchObject({
      newHire: false,
      owner: false,
      catchUpEligible: false,
      deferralUnit: 'dollars',
    });
  });

  test('keeps a label with separators and symbols', () => {
    const inputs = normalizePlanInputs({ cohorts: [cohort({ label: 'A~B & C=D #1' })] });
    expect(decodePlanInputs(encodePlanInputs(inputs))?.cohorts[0].label).toBe('A~B & C=D #1');
  });

  test('uses only the allowed keys, and a key from Part V never appears', () => {
    const withPersonal = {
      ...PRESETS[0].inputs,
      yourPay: 123_456,
      yourDeferral: 9,
      yourStateRate: 3,
      yourStateTaxedDeferral: true,
      includeMe: true,
    };
    const params = new URLSearchParams(encodePlanInputs(withPersonal));
    expect([...new Set(params.keys())].every((key) => (SHARE_KEYS as readonly string[]).includes(key))).toBe(true);
    expect(params.toString()).not.toMatch(/123456|yourPay|PA|includeMe/);
  });

  test.each(['', 'v=2&y=2026', 'y=2026', 'v=0'])('returns null for the wrong version in %j', (text) => {
    expect(decodePlanInputs(text)).toBeNull();
  });

  test('a hand-edited link cannot inject a bad value', () => {
    const result = decodePlanInputs('#v=1&y=2026&sh=evil&er=NaN&c=%E0%A4%A~x~y~z~q~w~e~r');
    expect(result?.planYear).toBe(2026);
    expect(result?.safeHarbor).toBe('none');
    expect(result?.cohorts[0].headcount).toBe(1);
  });
});

describe('storage', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    };
  };

  test('round trips', () => {
    const storage = memory();
    savePlanInputs(PRESETS[2].inputs, storage);
    expect(loadPlanInputs(storage)).toEqual(PRESETS[2].inputs);
  });

  test('returns null for nothing stored and for broken JSON', () => {
    const storage = memory();
    expect(loadPlanInputs(storage)).toBeNull();
    storage.setItem(PLAN_KEY, '{not json');
    expect(loadPlanInputs(storage)).toBeNull();
  });

  test('a save that throws does not throw', () => {
    expect(() =>
      savePlanInputs(PRESETS[0].inputs, {
        setItem: () => {
          throw new Error('quota');
        },
      }),
    ).not.toThrow();
  });

  test('canStore is false when the browser refuses a write, and leaves no probe behind', () => {
    const storage = { ...memory(), removeItem: () => undefined };
    expect(canStore(storage)).toBe(true);
    expect(
      canStore({
        setItem: () => {
          throw new Error('blocked');
        },
        removeItem: () => undefined,
      }),
    ).toBe(false);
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
      expect(loadPlanInputs()).toBeNull();
      expect(() => savePlanInputs(PRESETS[0].inputs)).not.toThrow();
      expect(canStore()).toBe(false);
      expect(() => clearPlanInputs()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('toPeople', () => {
  test('splits participation into savers and non-savers that add up to the headcount', () => {
    const { people } = toPeople([cohort({ headcount: 10, participation: 30 })]);
    expect(people.map((p) => p.weight)).toEqual([3, 7]);
    expect(people.map((p) => p.deferral)).toEqual([2_500, 0]);
  });

  test('leaves out empty rows', () => {
    expect(toPeople([cohort({ participation: 100 })]).people).toHaveLength(1);
    expect(toPeople([cohort({ participation: 0 })]).people).toHaveLength(1);
    expect(toPeople([cohort({ headcount: 0 })]).people).toHaveLength(0);
  });

  test('a new hire has no prior-year pay, and a blank prior-year pay means the same as pay', () => {
    const [newHire, blank, set] = toPeople([
      cohort({ newHire: true, priorYearPay: 200_000 }),
      cohort({ priorYearPay: null }),
      cohort({ priorYearPay: 80_000 }),
    ]).people;
    expect([newHire.priorYearPay, blank.priorYearPay, set.priorYearPay]).toEqual([null, 50_000, 80_000]);
  });

  test('dollar deferrals pass through and percent deferrals use pay', () => {
    expect(toPeople([cohort({ deferral: 6_000, deferralUnit: 'dollars' })]).people[0].deferral).toBe(6_000);
    expect(toPeople([cohort({ pay: 80_000, deferral: 10 })]).people[0].deferral).toBe(8_000);
  });
});

describe('planSettings', () => {
  test('turns the earnings rate from a percent into a fraction', () => {
    expect(planSettings(normalizePlanInputs({ ...PRESETS[0].inputs, earningsRate: 5 })).earningsRate).toBe(0.05);
  });

  test('a failing plan adds the earnings to the refund at that fraction', () => {
    const withEarnings = analyzeWorkforce(normalizePlanInputs({ ...PRESETS[1].inputs, earningsRate: 5 }));
    const row = withEarnings.analysis.refund!.rows.find((entry) => entry.refundEach > 0)!;
    expect(row.refundWithEarningsEach).toBeCloseTo(row.refundEach * 1.05, 2);
  });
});

describe('refundByCohort', () => {
  test('puts each refund into the cohort that it came from, and none into NHCE cohorts', () => {
    const work = analyzeWorkforce(PRESETS[1].inputs);
    const byCohort = refundByCohort(work, PRESETS[1].inputs.cohorts.length);
    const refundTotal = work.analysis.refund!.totalRefund;
    expect(byCohort.reduce((sum, row) => sum + row.total, 0)).toBeCloseTo(refundTotal, 1);
    expect(byCohort[0].total).toBe(0);
    expect(byCohort[1].total).toBe(0);
    expect(byCohort[2].total).toBeGreaterThan(0);
  });

  test('is all zero for a plan that passes', () => {
    const work = analyzeWorkforce(PRESETS[0].inputs);
    expect(refundByCohort(work, 5).every((row) => row.total === 0)).toBe(true);
  });

  test('works when the top-paid group splits a cohort in two', () => {
    const inputs = normalizePlanInputs({
      ...PRESETS[0].inputs,
      topPaidGroup: true,
      cohorts: [
        cohort({ id: 'a', headcount: 7, pay: 300_000, deferral: 10 }),
        cohort({ id: 'b', headcount: 30, pay: 40_000, deferral: 1, participation: 10 }),
      ],
    });
    const work = analyzeWorkforce(inputs);
    const byCohort = refundByCohort(work, 2);
    expect(byCohort[1].total).toBe(0);
    expect(byCohort[0].total).toBeCloseTo(work.analysis.refund!.totalRefund, 1);
  });
});

describe('toPeople groups', () => {
  test('both rows of a cohort share the cohort index as their group', () => {
    const { people } = toPeople([cohort({ participation: 50 }), cohort({ id: 'c1' })]);
    expect(people.map((person) => person.group)).toEqual([0, 0, 1]);
  });

  test('a top-paid cutoff inside a cohort takes the same share of its savers and its non-savers', () => {
    const inputs = normalizePlanInputs({
      topPaidGroup: true,
      cohorts: [
        cohort({ headcount: 10, pay: 200_000, participation: 60, deferral: 6 }),
        cohort({ id: 'c1', headcount: 10, pay: 60_000, deferral: 3 }),
      ],
    });
    const { analysis } = analyzeWorkforce(inputs);
    const hceWeight = analysis.evaluation.people
      .filter((entry) => entry.isHce)
      .map((entry) => [entry.person.deferral > 0, Math.round(entry.person.weight * 100) / 100] as const);
    expect(hceWeight).toEqual([
      [true, 2.4],
      [false, 1.6],
    ]);
  });
});

describe('withDeferralUnit', () => {
  test('keeps the same dollars when the unit changes, and never goes above 100 percent', () => {
    const percent = cohort({ pay: 100_000, deferral: 6, deferralUnit: 'percent' });
    const dollars = withDeferralUnit(percent, 'dollars');
    expect(dollars).toMatchObject({ deferral: 6_000, deferralUnit: 'dollars' });
    expect(withDeferralUnit(dollars, 'percent')).toMatchObject({ deferral: 6, deferralUnit: 'percent' });
    expect(withDeferralUnit(cohort({ pay: 1_000, deferral: 6_000, deferralUnit: 'dollars' }), 'percent').deferral).toBe(
      100,
    );
    expect(withDeferralUnit(cohort({ pay: 0, deferral: 500, deferralUnit: 'dollars' }), 'percent').deferral).toBe(0);
  });

  test('returns the same row when the unit does not change', () => {
    const row = cohort();
    expect(withDeferralUnit(row, row.deferralUnit)).toBe(row);
  });
});

describe('withDeferralDefault', () => {
  const row = (patch: Partial<Cohort> = {}): Cohort => cohort({ deferral: NHCE_DEFAULT_PERCENT, ...patch });
  const limit2026 = limitsFor(2026).electiveDeferralLimit;

  test.each([
    ['an owner', { owner: true }],
    ['pay above the threshold', { pay: 160_001 }],
  ])('a group that becomes an HCE through %s starts at the limit in dollars', (_name, patch) => {
    const before = row();
    expect(withDeferralDefault(before, { ...before, ...patch }, 2026)).toMatchObject({
      deferralUnit: 'dollars',
      deferral: limit2026,
    });
  });

  test('pay equal to the threshold is not above it, so nothing changes', () => {
    const before = row();
    const after = { ...before, pay: limitsFor(2025).hceCompThreshold };
    expect(withDeferralDefault(before, after, 2026)).toBe(after);
  });

  test('a deferral that a person typed is never replaced', () => {
    const before = row({ deferral: 8 });
    const after = { ...before, owner: true };
    expect(withDeferralDefault(before, after, 2026)).toBe(after);
  });

  test('a group that was already an HCE keeps its deferral', () => {
    const before = row({ owner: true });
    const after = { ...before, pay: 300_000 };
    expect(withDeferralDefault(before, after, 2026)).toBe(after);
  });

  test('a new hire with high pay is not an HCE, so nothing changes', () => {
    const before = row({ newHire: true });
    const after = { ...before, pay: 300_000 };
    expect(withDeferralDefault(before, after, 2026)).toBe(after);
  });

  test('a group that stops being an HCE returns to the default only when it still has the limit', () => {
    const hce = row({ pay: 300_000, deferralUnit: 'dollars', deferral: limit2026 });
    expect(withDeferralDefault(hce, { ...hce, pay: 50_000 }, 2026)).toMatchObject({
      deferralUnit: 'percent',
      deferral: NHCE_DEFAULT_PERCENT,
    });
    const typed = { ...hce, deferral: 20_000 };
    const after = { ...typed, pay: 50_000 };
    expect(withDeferralDefault(typed, after, 2026)).toBe(after);
  });
});

describe('withPlanYear', () => {
  const plan = (rows: Partial<Cohort>[]): PlanInputs => ({
    ...defaultPlanInputs(),
    planYear: 2026,
    cohorts: rows.map((patch, index) => ({ ...cohort({ id: `c${index}` }), ...patch })),
  });

  test('moves a group that defers the old limit in dollars to the new limit', () => {
    const moved = withPlanYear(plan([{ deferralUnit: 'dollars', deferral: 24_500 }]), 2027);
    expect(moved.planYear).toBe(2027);
    expect(moved.cohorts[0]).toMatchObject({ deferralUnit: 'dollars', deferral: 25_500 });
  });

  test('leaves a typed dollar amount, a percent that equals the limit, and the other fields alone', () => {
    const input = plan([
      { deferralUnit: 'dollars', deferral: 10_000 },
      { deferralUnit: 'percent', deferral: 24_500 },
      { pay: 31_000 },
    ]);
    const moved = withPlanYear(input, 2027);
    expect(moved.cohorts.map((cohort) => cohort.deferral)).toEqual([10_000, 24_500, input.cohorts[2].deferral]);
    expect(moved.cohorts[2].pay).toBe(31_000);
  });

  test('returns equal cohorts when the year does not change', () => {
    const input = plan([{ deferralUnit: 'dollars', deferral: 24_500 }]);
    expect(withPlanYear(input, 2026).cohorts).toEqual(input.cohorts);
  });
});
