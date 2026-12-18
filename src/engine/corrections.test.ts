import { describe, expect, test } from 'vitest';
import {
  analyze,
  averageRatio,
  computeQnec,
  computeRefund,
  evaluatePlan,
  hceLimit,
  runTest,
  safeHarborCost,
  safeHarborCosts,
  summarizeTopPaid,
  type Person,
  type PlanSettings,
  type RefundRow,
} from './index.ts';
import { roundToHundredth } from './numbers.ts';

const SETTINGS: PlanSettings = { planYear: 2026, topPaidGroup: null, safeHarbor: 'none', earningsRate: 0 };

const highPaid = (overrides: Partial<Person> = {}): Person => ({
  weight: 1,
  pay: 200_000,
  priorYearPay: 200_000,
  owner: false,
  deferral: 12_000,
  ...overrides,
});

const rank = (overrides: Partial<Person> = {}): Person => ({
  weight: 1,
  pay: 60_000,
  priorYearPay: 60_000,
  owner: false,
  deferral: 1_200,
  ...overrides,
});

const row = (overrides: Partial<RefundRow> = {}): RefundRow => ({
  weight: 1,
  ratio: 6,
  payCounted: 200_000,
  deferralCounted: 12_000,
  catchUpRoom: 0,
  ...overrides,
});

describe('Vector A: the two-step refund of the regulation example', () => {
  const result = computeRefund(
    [
      row({ ratio: 6, payCounted: 200_000, deferralCounted: 12_000 }),
      row({ ratio: 7, payCounted: 128_000, deferralCounted: 8_960 }),
    ],
    5,
  );

  test('step 1 levels the ratios to 5% and finds $4,560 of excess', () => {
    expect(result.ceilingRatio).toBeCloseTo(5, 9);
    expect(result.rows.map((entry) => entry.excessEach)).toEqual([2_000, 2_560]);
    expect(result.totalExcess).toBe(4_560);
  });

  test('step 2 levels the dollars and refunds $3,800 and $760', () => {
    expect(result.ceilingDollars).toBeCloseTo(8_200, 6);
    expect(result.rows.map((entry) => entry.refundEach)).toEqual([3_800, 760]);
    expect(result.totalRefund).toBe(4_560);
  });

  test('the regulation example leaves a recomputed HCE ratio above the limit, because step 2 moves dollars between different pays', () => {
    const kept = [
      { ratio: roundToHundredth((12_000 - 3_800) / 2_000), weight: 1 },
      { ratio: roundToHundredth((8_960 - 760) / 1_280), weight: 1 },
    ];
    expect(kept.map((entry) => entry.ratio)).toEqual([4.1, 6.41]);
    expect(averageRatio(kept)).toBe(5.26);
    expect(averageRatio(kept)).toBeGreaterThan(5);
  });

  test('earnings add to the refund', () => {
    const withEarnings = computeRefund([row({ ratio: 8, deferralCounted: 16_000 })], 5, 0.1);
    expect(withEarnings.rows[0].refundWithEarningsEach).toBeCloseTo(withEarnings.rows[0].refundEach * 1.1, 2);
  });
});

describe('the dollars decide who pays, not the percent', () => {
  test('an HCE with the highest percent but a small dollar deferral gets no refund', () => {
    const result = computeRefund(
      [
        row({ ratio: 6.81, payCounted: 360_000, deferralCounted: 24_500 }),
        row({ ratio: 12, payCounted: 100_000, deferralCounted: 12_000 }),
      ],
      6,
    );
    expect(result.totalExcess).toBe(8_916);
    expect(result.rows.map((entry) => entry.refundEach)).toEqual([8_916, 0]);
  });
});

describe('catch-up treatment keeps part of the share in the plan', () => {
  const share = (catchUpRoom: number) =>
    computeRefund([row({ ratio: 8, payCounted: 100_000, deferralCounted: 8_000, catchUpRoom })], 5);

  test('room smaller than the share lowers the refund by the room', () => {
    const [entry] = share(2_000).rows;
    expect(entry).toMatchObject({ apportionedEach: 3_000, retainedAsCatchUpEach: 2_000, refundEach: 1_000 });
  });

  test('room larger than the share lowers the refund to zero', () => {
    const [entry] = share(5_000).rows;
    expect(entry).toMatchObject({ retainedAsCatchUpEach: 3_000, refundEach: 0 });
  });

  test('a person with no room gets the full refund', () => {
    expect(share(0).rows[0].refundEach).toBe(3_000);
  });

  test('earnings follow only the refunded part, not the part kept as catch-up', () => {
    const [entry] = computeRefund(
      [row({ ratio: 8, payCounted: 100_000, deferralCounted: 8_000, catchUpRoom: 2_000 })],
      5,
      0.1,
    ).rows;
    expect(entry).toMatchObject({ refundEach: 1_000, refundWithEarningsEach: 1_100 });
  });

  test('catch-up room follows the age flag and the year limit, and a low pay does not shrink it', () => {
    const rooms = evaluatePlan(
      [
        highPaid({ deferral: 20_000, catchUpEligible: true }),
        highPaid({ deferral: 20_000 }),
        highPaid({ deferral: 30_000, catchUpEligible: true }),
        highPaid({ deferral: 40_000, catchUpEligible: true }),
        highPaid({ pay: 20_000, deferral: 19_000, catchUpEligible: true }),
        highPaid({ pay: 30_000, deferral: 24_500, catchUpEligible: true }),
        highPaid({ pay: 30_000, deferral: 30_000, catchUpEligible: true }),
      ],
      2026,
    ).people.map((entry) => entry.catchUpRoom);
    expect(rooms).toEqual([8_000, 0, 2_500, 0, 8_000, 8_000, 2_500]);
  });
});

describe('Vector I: equal dollars share equally', () => {
  test('ten HCEs with equal dollars each get the same refund', () => {
    const people = [
      ...Array.from({ length: 10 }, () => highPaid({ deferral: 20_000 })),
      rank({ weight: 20, deferral: 600 }),
    ];
    const analysis = analyze(people, SETTINGS);
    expect(analysis.status).toBe('fail');
    const refunds = analysis.refund!.rows.map((entry) => entry.refundEach);
    expect(new Set(refunds).size).toBe(1);
    expect(refunds[0]).toBeGreaterThan(0);
    expect(analysis.refund!.totalRefund).toBeCloseTo(analysis.refund!.totalExcess, 1);
  });
});

describe('Vector H: the top-paid group', () => {
  const nine = [
    highPaid({ priorYearPay: 200_000 }),
    highPaid({ priorYearPay: 190_000 }),
    highPaid({ priorYearPay: 180_000 }),
    ...Array.from({ length: 6 }, () => rank({ priorYearPay: 100_000 })),
  ];
  const ten = [...nine, rank({ priorYearPay: 100_000 })];
  const hceCount = (people: Person[], rounding?: 'down' | 'nearest' | 'up') =>
    evaluatePlan(people, 2026, { topPaidGroup: rounding ? { rounding } : null }).people.filter((entry) => entry.isHce)
      .length;

  test('with the election off, every person above the threshold is an HCE', () => {
    expect(hceCount(ten)).toBe(3);
  });

  test('with the election on, 20% of ten employees is two, and the two highest paid are HCEs', () => {
    const result = evaluatePlan(ten, 2026, { topPaidGroup: { rounding: 'down' } });
    expect(result.people.map((entry) => entry.isHce)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(result.people[2].reasons).toEqual(['pay-above-threshold', 'not-in-top-paid-group']);
  });

  test('nine employees give a count of 1.8, and the rounding is the employer choice', () => {
    expect(hceCount(nine, 'down')).toBe(1);
    expect(hceCount(nine, 'nearest')).toBe(2);
    expect(hceCount(nine, 'up')).toBe(2);
  });

  test('eleven employees give a count of 2.2, so only rounding up reaches three', () => {
    const eleven = [...ten, rank({ priorYearPay: 100_000 })];
    expect(hceCount(eleven, 'down')).toBe(2);
    expect(hceCount(eleven, 'nearest')).toBe(2);
    expect(hceCount(eleven, 'up')).toBe(3);
  });

  test('a row that straddles the cutoff splits in two', () => {
    const result = evaluatePlan([highPaid({ weight: 10 }), rank({ weight: 10 })], 2026, {
      topPaidGroup: { rounding: 'down' },
    });
    expect(result.people.map((entry) => [entry.sourceIndex, entry.person.weight, entry.isHce])).toEqual([
      [0, 4, true],
      [0, 6, false],
      [1, 10, false],
    ]);
  });

  test('rows of equal pay keep their input order at the cutoff', () => {
    const result = evaluatePlan([highPaid(), highPaid(), ...Array.from({ length: 3 }, () => rank())], 2026, {
      topPaidGroup: { rounding: 'down' },
    });
    expect(result.people.slice(0, 2).map((entry) => entry.isHce)).toEqual([true, false]);
  });

  test('an owner stays an HCE outside the group, and a row with no pay last year is not ranked', () => {
    const result = evaluatePlan(
      [rank({ owner: true, priorYearPay: 30_000 }), highPaid({ priorYearPay: null }), highPaid(), rank(), rank()],
      2026,
      { topPaidGroup: { rounding: 'up' } },
    );
    expect(result.people.map((entry) => entry.isHce)).toEqual([true, false, true, false, false]);
  });

  test('a person with no pay last year is not one of the employees that the 20% counts', () => {
    const newHires = Array.from({ length: 10 }, () => rank({ priorYearPay: null }));
    const withHires = evaluatePlan([...ten, ...newHires], 2026, { topPaidGroup: { rounding: 'down' } });
    const without = evaluatePlan(ten, 2026, { topPaidGroup: { rounding: 'down' } });
    expect(withHires.people.filter((entry) => entry.isHce)).toHaveLength(2);
    expect(withHires.people.filter((entry) => entry.isHce)).toHaveLength(
      without.people.filter((entry) => entry.isHce).length,
    );
  });

  test('a cutoff inside a group takes the same share of every row, whatever the row order', () => {
    const savers = highPaid({ weight: 6, group: 0 });
    const nonSavers = highPaid({ weight: 4, group: 0, deferral: 0 });
    const others = [rank({ weight: 10 })];
    const hceWeight = (people: Person[], index: number) =>
      evaluatePlan(people, 2026, { topPaidGroup: { rounding: 'down' } })
        .people.filter((entry) => entry.sourceIndex === index && entry.isHce)
        .reduce((sum, entry) => sum + entry.person.weight, 0);
    expect(hceWeight([savers, nonSavers, ...others], 0)).toBeCloseTo(2.4);
    expect(hceWeight([savers, nonSavers, ...others], 1)).toBeCloseTo(1.6);
    const reversed = [highPaid({ weight: 4, group: 0, deferral: 0 }), highPaid({ weight: 6, group: 0 }), ...others];
    expect(hceWeight(reversed, 0)).toBeCloseTo(1.6);
    expect(hceWeight(reversed, 1)).toBeCloseTo(2.4);
  });
});

describe('the QNEC', () => {
  test('a plan at 3% against 6.5% needs 1.5 points of pay for every NHCE, and one hundredth less fails', () => {
    const test = runTest({ hce: [{ ratio: 6.5, weight: 1 }], nhce: [{ ratio: 3, weight: 4 }] });
    const qnec = computeQnec(test, 400_000);
    expect(qnec).toEqual({ percent: 1.5, cost: 6_000 });
    const lifted = (percent: number) =>
      runTest({ hce: [{ ratio: 6.5, weight: 1 }], nhce: [{ ratio: 3 + percent, weight: 4 }] });
    expect(lifted(qnec.percent).status).toBe('pass');
    expect(lifted(qnec.percent - 0.01).status).toBe('fail');
  });

  test('the percent rounds up to the next hundredth so that the plan passes', () => {
    const test = runTest({ hce: [{ ratio: 6.51, weight: 1 }], nhce: [{ ratio: 3, weight: 1 }] });
    const { percent } = computeQnec(test, 100_000);
    expect(percent).toBe(1.51);
    expect(hceLimit(3 + percent)).toBeGreaterThanOrEqual(6.51);
  });

  test('an NHCE with no pay gets no QNEC dollars, so the percent is higher and the plan still passes', () => {
    const hce = highPaid({ pay: 300_000, priorYearPay: 300_000, deferral: 24_500 });
    const paid = rank({ pay: 50_000, priorYearPay: 50_000, deferral: 1_000 });
    const unpaid = rank({ pay: 0, priorYearPay: 0, deferral: 0 });
    const analysis = analyze([hce, paid, unpaid], SETTINGS);
    expect(analysis.status).toBe('fail');
    const lift = (percent: number) =>
      analyze([hce, { ...paid, deferral: paid.deferral + (paid.pay * percent) / 100 }, unpaid], SETTINGS).status;
    expect(lift(analysis.qnec!.percent)).toBe('pass');
    expect(lift(analysis.qnec!.percent - 0.02)).toBe('fail');
  });

  test('a plan that passes needs no QNEC, and a plan with no NHCEs needs none', () => {
    const pass = runTest({ hce: [{ ratio: 4, weight: 1 }], nhce: [{ ratio: 3, weight: 1 }] });
    expect(computeQnec(pass, 100_000)).toEqual({ percent: 0, cost: 0 });
    const deemed = runTest({ hce: [{ ratio: 9, weight: 1 }], nhce: [] });
    expect(computeQnec(deemed, 0)).toEqual({ percent: 0, cost: 0 });
  });
});

describe('safe harbor cost', () => {
  const [nhce, hce] = evaluatePlan(
    [rank({ pay: 100_000, deferral: 6_000 }), highPaid({ deferral: 12_000 })],
    2026,
  ).people;

  test.each([
    ['basic', 4_000],
    ['enhanced', 4_000],
    ['nonelective', 3_000],
    ['qacaMatch', 3_500],
    ['qacaNonelective', 3_000],
  ] as const)('%s costs $%d for an NHCE with pay of $100,000 who defers 6%%', (design, cost) => {
    expect(safeHarborCost([nhce], design).cost).toBe(cost);
  });

  test.each([
    ['basic', 2, 2],
    ['basic', 10, 4],
    ['enhanced', 2, 2],
    ['enhanced', 10, 4],
    ['qacaMatch', 2, 1.5],
    ['qacaMatch', 10, 3.5],
  ] as const)('the %s match for a %i%% deferrer is %d%% of pay', (design, deferralPercent, matchPercent) => {
    const [saver] = evaluatePlan([rank({ pay: 100_000, deferral: deferralPercent * 1_000 })], 2026).people;
    expect(safeHarborCost([saver], design).percentOfPayroll).toBe(matchPercent);
  });

  test('a person who defers nothing gets no match but gets the nonelective amount', () => {
    const [saver] = evaluatePlan([rank({ pay: 100_000, deferral: 0 })], 2026).people;
    expect(safeHarborCost([saver], 'basic').cost).toBe(0);
    expect(safeHarborCost([saver], 'nonelective').cost).toBe(3_000);
  });

  test('the required cost leaves out HCEs unless the option asks for them', () => {
    expect(safeHarborCost([nhce, hce], 'nonelective').cost).toBe(3_000);
    expect(safeHarborCost([nhce, hce], 'nonelective', { includeHces: true }).cost).toBe(9_000);
  });

  test('the cost shows as a percent of the capped pay that it covers', () => {
    expect(safeHarborCost([nhce], 'basic').percentOfPayroll).toBe(4);
    expect(safeHarborCosts([nhce])).toHaveProperty('qacaNonelective');
  });
});

describe('negative cases', () => {
  const failing = [highPaid({ deferral: 20_000 }), rank({ weight: 20, deferral: 600 })];

  test('the failing plan fails with a refund and a QNEC', () => {
    const analysis = analyze(failing, SETTINGS);
    expect(analysis.status).toBe('fail');
    expect(analysis.refund!.totalRefund).toBeGreaterThan(0);
    expect(analysis.qnec!.percent).toBeGreaterThan(0);
  });

  test('a plan that passes has no excess, no refund, and no QNEC', () => {
    const analysis = analyze([highPaid({ deferral: 1_000 }), rank({ weight: 20, deferral: 3_000 })], SETTINGS);
    expect(analysis.status).toBe('pass');
    expect(analysis.refund).toMatchObject({ totalExcess: 0, totalRefund: 0 });
    expect(analysis.refund!.rows.every((entry) => entry.refundTotal === 0)).toBe(true);
    expect(analysis.qnec).toEqual({ percent: 0, cost: 0 });
    expect(analysis.headroom!.hceAdpPoints).toBeGreaterThan(0);
  });

  test('a safe harbor plan runs no test and refunds nothing, though the same workforce fails without it', () => {
    const analysis = analyze(failing, { ...SETTINGS, safeHarbor: 'nonelective' });
    expect(analysis).toMatchObject({ status: 'exempt', test: null, refund: null, qnec: null, headroom: null });
    expect(analysis.safeHarborCosts.nonelective.cost).toBeGreaterThan(0);
    expect(analyze(failing, SETTINGS).status).toBe('fail');
  });

  test('a plan with no NHCE is deemed to pass and refunds nothing', () => {
    const analysis = analyze([highPaid({ deferral: 24_500 })], SETTINGS);
    expect(analysis.status).toBe('deemed-pass');
    expect(analysis.refund!.totalRefund).toBe(0);
  });

  test('an HCE who defers nothing never gets a refund', () => {
    const analysis = analyze(
      [highPaid({ deferral: 20_000 }), highPaid({ deferral: 0 }), rank({ weight: 20, deferral: 600 })],
      SETTINGS,
    );
    expect(analysis.status).toBe('fail');
    expect(analysis.refund!.rows.map((entry) => entry.refundEach)[1]).toBe(0);
  });

  test('an NHCE never gets a refund: the refund has one row per HCE and none for an NHCE', () => {
    const analysis = analyze(failing, SETTINGS);
    const hceRows = analysis.evaluation.people.filter((entry) => entry.isHce).length;
    expect(analysis.refund!.rows).toHaveLength(hceRows);
    expect(analysis.evaluation.people.filter((entry) => !entry.isHce).length).toBeGreaterThan(0);
  });
});

describe('invariants on random workforces', () => {
  let seed = 20_261_218;
  const random = () => {
    seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return seed / 4_294_967_296;
  };
  const between = (low: number, high: number) => low + random() * (high - low);

  function workforce(): Person[] {
    const hces = Array.from({ length: 1 + Math.floor(random() * 6) }, () => {
      const pay = between(170_000, 500_000);
      return highPaid({
        weight: 1 + Math.floor(random() * 4),
        pay,
        priorYearPay: pay,
        deferral: Math.round(between(0, 24_500)),
        catchUpEligible: random() < 0.3,
      });
    });
    const nhces = Array.from({ length: 1 + Math.floor(random() * 4) }, () => {
      const pay = between(30_000, 140_000);
      return rank({
        weight: 1 + Math.floor(random() * 30),
        pay,
        priorYearPay: pay,
        deferral: Math.round(pay * between(0, 0.08)),
      });
    });
    return [...hces, ...nhces];
  }

  test('300 workforces keep every refund invariant', () => {
    let failed = 0;
    for (let trial = 0; trial < 300; trial++) {
      const people = workforce();
      const analysis = analyze(people, SETTINGS);
      const refund = analysis.refund!;
      const hces = analysis.evaluation.people.filter((entry) => entry.isHce);
      if (analysis.status !== 'fail') {
        expect(refund.totalRefund).toBe(0);
        expect(analysis.qnec!.cost).toBe(0);
        continue;
      }
      failed++;
      const apportioned = refund.rows.reduce(
        (sum, entry, index) => sum + entry.apportionedEach * hces[index].person.weight,
        0,
      );
      expect(apportioned).toBeCloseTo(refund.totalExcess, 0);
      expect(refund.totalRefund + refund.totalRetainedAsCatchUp).toBeCloseTo(refund.totalExcess, 0);
      refund.rows.forEach((entry, index) => {
        expect(entry.refundEach).toBeLessThanOrEqual(hces[index].counted.deferralCounted + 0.01);
        expect(entry.refundEach).toBeGreaterThanOrEqual(0);
      });
      const lifted = runTest({
        hce: analysis.evaluation.groups.hce,
        nhce: analysis.evaluation.groups.nhce.map((member) => ({
          ...member,
          ratio: member.ratio + analysis.qnec!.percent,
        })),
      });
      expect(lifted.status).toBe('pass');
    }
    expect(failed).toBeGreaterThan(30);
  });
});

describe('dollar amounts weigh each row by its headcount', () => {
  test('the refund levels the highest ratio first and counts every person of a row', () => {
    const result = computeRefund(
      [
        row({ weight: 3, ratio: 8, payCounted: 100_000, deferralCounted: 8_000 }),
        row({ weight: 2, ratio: 4, payCounted: 100_000, deferralCounted: 4_000 }),
      ],
      5,
    );
    expect(result.totalExcess).toBeCloseTo(7_000, 2);
    expect(result.totalRefund).toBeCloseTo(7_000, 2);
    expect(result.rows[0].refundTotal).toBeCloseTo(7_000, 2);
    expect(result.rows[0].refundEach).toBeCloseTo(7_000 / 3, 2);
    expect(result.rows[1].refundTotal).toBe(0);
  });

  test('the QNEC costs its percent of the pay of every NHCE, counting each person', () => {
    const analysis = analyze(
      [highPaid({ deferral: 13_000 }), rank({ weight: 100, pay: 50_000, priorYearPay: 50_000, deferral: 1_500 })],
      SETTINGS,
    );
    expect(analysis.qnec).toEqual({ percent: 1.5, cost: 75_000 });
  });

  test('the basic match costs 3.5% of pay for a 4% deferrer, counting each person', () => {
    const { people } = evaluatePlan(
      [highPaid(), rank({ weight: 10, pay: 50_000, priorYearPay: 50_000, deferral: 2_000 })],
      2026,
    );
    expect(safeHarborCost(people, 'basic')).toEqual({ cost: 17_500, percentOfPayroll: 3.5 });
    expect(safeHarborCost(people, 'basic', { includeHces: true }).cost).toBeGreaterThan(17_500);
  });
});

describe('the summary of the top-paid group', () => {
  const paid = (priorYearPay: number | null, weight = 1) => rank({ priorYearPay, weight });
  const ten = [200, 190, 180, 100, 100, 100, 100, 100, 100, 100].map((thousand) => paid(thousand * 1_000));

  test('says how many people count, how many are in the group, and the lowest pay in it', () => {
    expect(summarizeTopPaid(ten, { rounding: 'down' })).toEqual({
      employees: 10,
      size: 2,
      cutoffPay: 190_000,
      splitsAtCutoff: false,
      withoutPay: 0,
    });
  });

  test('has no cutoff when 20% rounds down to nobody', () => {
    expect(summarizeTopPaid(ten.slice(0, 4), { rounding: 'down' })).toMatchObject({ size: 0, cutoffPay: null });
  });

  test('does not count a person with no pay last year, and reports how many were left out', () => {
    const result = summarizeTopPaid([...ten, paid(null, 3)], { rounding: 'down' });
    expect(result).toMatchObject({ employees: 10, size: 2, withoutPay: 3 });
  });

  test('reports a split when people with the cutoff pay share the last places', () => {
    const tied = [paid(300_000), rank({ priorYearPay: 100_000, weight: 9, group: 1 })];
    expect(summarizeTopPaid(tied, { rounding: 'down' })).toMatchObject({
      size: 2,
      cutoffPay: 100_000,
      splitsAtCutoff: true,
    });
  });

  test('agrees with the group that the test uses', () => {
    const inGroup = evaluatePlan(ten, 2026, { topPaidGroup: { rounding: 'down' } }).people.filter(
      (entry) => entry.isHce,
    );
    expect(inGroup.map((entry) => entry.person.priorYearPay)).toEqual([200_000, 190_000]);
    expect(summarizeTopPaid(ten, { rounding: 'down' }).size).toBe(2);
  });
});
