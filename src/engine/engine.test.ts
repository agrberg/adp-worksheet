import { describe, expect, test } from 'vitest';
import {
  DEFAULT_PLAN_YEAR,
  PLAN_YEARS,
  YEAR_LIMITS,
  adr,
  averageRatio,
  classify,
  countedAmounts,
  evaluatePlan,
  hceLimit,
  limitsFor,
  lowestPassingNhceAdp,
  runTest,
  type Person,
} from './index.ts';

const person = (overrides: Partial<Person> = {}): Person => ({
  weight: 1,
  pay: 100_000,
  priorYearPay: 100_000,
  owner: false,
  deferral: 0,
  ...overrides,
});

describe('Vector A: the regulation example (26 CFR 1.401(k)-2(b)(2)(viii), Example 1)', () => {
  const result = runTest({
    hce: [
      { ratio: 6, weight: 1 },
      { ratio: 7, weight: 1 },
    ],
    nhce: [{ ratio: 3, weight: 1 }],
  });

  test('the HCE ADP is 6.5 and the limit is 5, so the plan fails', () => {
    expect(result.hceAdp).toBe(6.5);
    expect(result.lines?.line6).toBe(5);
    expect(result.status).toBe('fail');
    expect(result.lines?.line9).toBe(-1.5);
  });

  test('the worksheet lines follow the form', () => {
    expect(result.lines).toEqual({
      line1: 3,
      line2: 3.75,
      line3: 5,
      line4: 6,
      line5: 5,
      line6: 5,
      line7: 6.5,
      line9: -1.5,
    });
  });

  test('the ratios of the example follow from its pay and deferral', () => {
    const limits = limitsFor(2026);
    expect(adr(200_000, 12_000, limits)).toBe(6);
    expect(adr(128_000, 8_960, limits)).toBe(7);
  });
});

describe('Vector B: the limit function', () => {
  test.each([
    [1, 2],
    [2, 4],
    [5, 7],
    [8, 10],
    [10, 12.5],
  ])('an NHCE ADP of %d allows an HCE ADP of %d', (nhceAdp, expected) => {
    expect(hceLimit(nhceAdp)).toBe(expected);
  });

  test('the phases join with no gap at 2 and at 8', () => {
    expect(hceLimit(2 - 1e-9)).toBeCloseTo(4, 6);
    expect(hceLimit(8 + 1e-9)).toBeCloseTo(10, 6);
  });

  test('the limit is never below the NHCE ADP, on a grid', () => {
    for (let n = 0; n <= 20; n += 0.05) expect(hceLimit(n)).toBeGreaterThanOrEqual(n);
  });

  test('the inverse returns the lowest NHCE ADP that passes, on a grid', () => {
    for (let h = 0; h <= 30; h += 0.05) {
      const n = lowestPassingNhceAdp(h);
      expect(hceLimit(n)).toBeGreaterThanOrEqual(h - 1e-6);
      expect(hceLimit(n - 0.01)).toBeLessThan(h);
    }
  });

  test('the inverse is exact at each phase edge', () => {
    expect(lowestPassingNhceAdp(4)).toBe(2);
    expect(lowestPassingNhceAdp(10)).toBe(8);
    expect(lowestPassingNhceAdp(3.99)).toBeCloseTo(1.995, 6);
    expect(lowestPassingNhceAdp(12.5)).toBe(10);
  });
});

describe('who is an HCE', () => {
  test('Vector C: a new hire is an NHCE, and the same person with high pay last year is an HCE', () => {
    expect(classify({ owner: false, priorYearPay: null }, 2026)).toEqual({
      isHce: false,
      reasons: ['no-pay-last-year'],
    });
    expect(classify({ owner: false, priorYearPay: 150_001 }, 2026).isHce).toBe(false);
    expect(classify({ owner: false, priorYearPay: 200_000 }, 2026).isHce).toBe(true);
  });

  test.each([
    [2023, 22_500, 330_000, 150_000, 7_500],
    [2024, 23_000, 345_000, 155_000, 7_500],
    [2025, 23_500, 350_000, 160_000, 7_500],
    [2026, 24_500, 360_000, 160_000, 8_000],
    [2027, 25_500, 375_000, 170_000, 8_500],
  ])('the %i limits match the IRS notice', (year, deferral, pay, hce, catchUp) => {
    expect(limitsFor(year)).toMatchObject({
      electiveDeferralLimit: deferral,
      compensationLimit: pay,
      hceCompThreshold: hce,
      catchUpLimit: catchUp,
    });
  });

  test('Vector D: pay equal to the threshold of the year before makes an NHCE, one dollar more makes an HCE', () => {
    expect(limitsFor(2025).hceCompThreshold).toBe(160_000);
    expect(classify({ owner: false, priorYearPay: 160_000 }, 2026).isHce).toBe(false);
    expect(classify({ owner: false, priorYearPay: 160_001 }, 2026).isHce).toBe(true);
  });

  test('plan year 2027 uses the 2026 threshold (not the 2027 row), and plan year 2024 uses the 2023 threshold', () => {
    expect(classify({ owner: false, priorYearPay: 165_000 }, 2027).isHce).toBe(true);
    expect(classify({ owner: false, priorYearPay: 160_000 }, 2027).isHce).toBe(false);
    expect(classify({ owner: false, priorYearPay: 152_000 }, 2024).isHce).toBe(true);
    expect(classify({ owner: false, priorYearPay: 152_000 }, 2025).isHce).toBe(false);
  });

  test('Vector E: an owner is an HCE at any pay, with or without pay last year', () => {
    expect(classify({ owner: true, priorYearPay: 40_000 }, 2026)).toEqual({ isHce: true, reasons: ['owner'] });
    expect(classify({ owner: true, priorYearPay: null }, 2026).isHce).toBe(true);
  });

  test('the pay limit of 401(a)(17) does not hide high pay from the HCE test', () => {
    expect(classify({ owner: false, priorYearPay: 5_000_000 }, 2026).isHce).toBe(true);
  });

  test('a person outside the top-paid group is an NHCE, and the reasons say why', () => {
    expect(classify({ owner: false, priorYearPay: 500_000 }, 2026, false)).toEqual({
      isHce: false,
      reasons: ['pay-above-threshold', 'not-in-top-paid-group'],
    });
  });

  test('an owner stays an HCE outside the top-paid group', () => {
    expect(classify({ owner: true, priorYearPay: 10_000 }, 2026, false).isHce).toBe(true);
  });
});

describe('Vectors F and G: the pay cap and the catch-up cap', () => {
  const limits = limitsFor(2026);

  test('Vector F: pay of $1,000,000 and a deferral of $24,500 use the capped pay', () => {
    expect(countedAmounts(1_000_000, 24_500, limits)).toEqual({ payCounted: 360_000, deferralCounted: 24_500 });
    expect(adr(1_000_000, 24_500, limits)).toBe(6.81);
  });

  test('Vector G: a deferral above the limit counts only up to the limit', () => {
    expect(countedAmounts(400_000, 32_500, limits).deferralCounted).toBe(24_500);
  });

  test('a person with no pay has a ratio of 0', () => {
    expect(adr(0, 0, limits)).toBe(0);
  });

  test('a person who defers nothing has a ratio of 0', () => {
    expect(adr(80_000, 0, limits)).toBe(0);
  });
});

describe('the average of ratios', () => {
  test('employees who defer nothing pull the average down', () => {
    expect(
      averageRatio([
        { ratio: 6, weight: 1 },
        { ratio: 0, weight: 3 },
      ]),
    ).toBe(1.5);
  });

  test('the average is the average of ratios, not total dollars over total pay', () => {
    const limits = limitsFor(2026);
    const small = adr(50_000, 5_000, limits);
    const large = adr(300_000, 15_000, limits);
    expect(
      averageRatio([
        { ratio: small, weight: 1 },
        { ratio: large, weight: 1 },
      ]),
    ).toBe(7.5);
  });

  test('a fractional weight counts in proportion', () => {
    expect(
      averageRatio([
        { ratio: 4, weight: 0.5 },
        { ratio: 8, weight: 1.5 },
      ]),
    ).toBe(7);
  });

  test('the average is rounded to the nearest hundredth of a point', () => {
    expect(
      averageRatio([
        { ratio: 1, weight: 1 },
        { ratio: 0, weight: 2 },
      ]),
    ).toBe(0.33);
  });
});

describe('runTest', () => {
  test('Vector J: with no eligible NHCE the plan is deemed to pass and nothing divides by zero', () => {
    const result = runTest({ hce: [{ ratio: 9, weight: 2 }], nhce: [] });
    expect(result).toEqual({ status: 'deemed-pass', lines: null, hceAdp: 9 });
  });

  test('NHCE rows of zero weight count as no NHCE', () => {
    expect(runTest({ hce: [{ ratio: 9, weight: 1 }], nhce: [{ ratio: 0, weight: 0 }] }).status).toBe('deemed-pass');
  });

  test('an HCE ADP equal to the limit passes with a margin of 0', () => {
    const result = runTest({ hce: [{ ratio: 5, weight: 1 }], nhce: [{ ratio: 3, weight: 1 }] });
    expect(result.status).toBe('pass');
    expect(result.lines?.line9).toBe(0);
  });

  test('an HCE ADP one hundredth over the limit fails', () => {
    expect(runTest({ hce: [{ ratio: 5.01, weight: 1 }], nhce: [{ ratio: 3, weight: 1 }] }).status).toBe('fail');
  });

  test('a plan with no HCEs passes', () => {
    expect(runTest({ hce: [], nhce: [{ ratio: 3, weight: 4 }] }).status).toBe('pass');
  });

  test('an NHCE ADP override replaces the NHCE average and also works with no NHCEs', () => {
    const groups = { hce: [{ ratio: 6.5, weight: 1 }], nhce: [{ ratio: 3, weight: 1 }] };
    expect(runTest(groups, { nhceAdpOverride: 5 }).status).toBe('pass');
    expect(runTest({ hce: groups.hce, nhce: [] }, { nhceAdpOverride: 3 }).status).toBe('fail');
  });
});

describe('evaluatePlan', () => {
  test('a workforce sorts into HCE and NHCE groups and runs the test', () => {
    const result = evaluatePlan(
      [
        person({ pay: 200_000, priorYearPay: 200_000, deferral: 12_000 }),
        person({ weight: 4, pay: 60_000, priorYearPay: 60_000, deferral: 1_800 }),
        person({ weight: 2, pay: 60_000, priorYearPay: 60_000, deferral: 0 }),
        person({ pay: 150_000, priorYearPay: null, deferral: 4_500 }),
      ],
      2026,
    );
    expect(result.people.map((entry) => entry.isHce)).toEqual([true, false, false, false]);
    expect(result.test.hceAdp).toBe(6);
    expect(result.test.lines?.line1).toBe(2.14);
    expect(result.test.lines?.line6).toBe(4.14);
    expect(result.test.status).toBe('fail');
  });

  test('a person with a deferral above the limit has the catch-up part left out of the ratio', () => {
    const [entry] = evaluatePlan([person({ pay: 100_000, deferral: 32_500 })], 2026).people;
    expect(entry.ratio).toBe(24.5);
  });
});

describe('year tables', () => {
  test('every row has a notice and an IRS URL', () => {
    for (const row of YEAR_LIMITS) {
      expect(row.source.notice).toMatch(/^Notice \d{4}-\d+$/);
      expect(row.source.url).toMatch(/^https:\/\/www\.irs\.gov\//);
    }
  });

  test('every offered plan year has its own row and the row of the year before', () => {
    for (const year of PLAN_YEARS) {
      expect(() => limitsFor(year)).not.toThrow();
      expect(() => limitsFor(year - 1)).not.toThrow();
    }
    expect(PLAN_YEARS).toContain(DEFAULT_PLAN_YEAR);
  });

  test('the rows are listed newest first', () => {
    const years = YEAR_LIMITS.map((row) => row.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  test('a year with no row is an error', () => {
    expect(() => limitsFor(2020)).toThrow(RangeError);
  });
});
