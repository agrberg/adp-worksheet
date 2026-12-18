import { describe, expect, test } from 'vitest';
import { PA_RATE, illustrateRefundTax, type TaxIllustrationInput } from './taxIllustration.ts';

const base: TaxIllustrationInput = {
  contribution: 10_000,
  earnings: 0,
  rothShare: 0,
  federalRate: 0.24,
  state: 'none',
  stateRate: 0,
};

describe('federal', () => {
  test('taxes a pre-tax refund in full, and nets out the tax', () => {
    expect(illustrateRefundTax(base)).toMatchObject({
      gross: 10_000,
      federalTaxable: 10_000,
      federalTax: 2_400,
      typicalWithholding: 1_000,
      stateTax: 0,
      net: 7_600,
    });
  });

  test('a pure Roth refund with no earnings has nothing to tax', () => {
    const result = illustrateRefundTax({ ...base, rothShare: 1 });
    expect(result).toMatchObject({
      gross: 10_000,
      federalTaxable: 0,
      federalTax: 0,
      typicalWithholding: 0,
      net: 10_000,
    });
  });

  test('earnings on Roth money are taxable', () => {
    expect(illustrateRefundTax({ ...base, rothShare: 1, earnings: 500 })).toMatchObject({
      federalTaxable: 500,
      federalTax: 120,
    });
  });

  test('half Roth taxes half of the contribution plus all earnings', () => {
    expect(illustrateRefundTax({ ...base, rothShare: 0.5, earnings: 200 }).federalTaxable).toBe(5_200);
  });

  test('a loss lowers the taxable part and never makes it negative', () => {
    expect(illustrateRefundTax({ ...base, earnings: -400 }).federalTaxable).toBe(9_600);
    expect(illustrateRefundTax({ ...base, rothShare: 1, earnings: -400 })).toMatchObject({
      federalTaxable: 0,
      federalTax: 0,
    });
  });

  test('a zero rate gives zero tax', () => {
    expect(illustrateRefundTax({ ...base, federalRate: 0 }).federalTax).toBe(0);
  });
});

describe('state', () => {
  test('Pennsylvania taxes the earnings only, at the flat rate', () => {
    const result = illustrateRefundTax({ ...base, state: 'PA', earnings: 1_000, stateRate: 0.09 });
    expect(result.stateTaxable).toBe(1_000);
    expect(result.stateTax).toBe(Math.round(1_000 * PA_RATE));
  });

  test('Pennsylvania taxes nothing when there are no earnings, whatever the rate field holds', () => {
    expect(illustrateRefundTax({ ...base, state: 'PA', stateRate: 0.09 })).toMatchObject({
      stateTaxable: 0,
      stateTax: 0,
    });
  });

  test('California follows the federal taxable part at the chosen rate', () => {
    const result = illustrateRefundTax({ ...base, state: 'CA', stateRate: 0.093, rothShare: 0.5 });
    expect(result.stateTaxable).toBe(5_000);
    expect(result.stateTax).toBe(465);
  });

  test('no state means no state tax, whatever the rate field holds', () => {
    expect(illustrateRefundTax({ ...base, state: 'none', stateRate: 0.5 }).stateTax).toBe(0);
  });

  test('net is gross less both taxes', () => {
    const result = illustrateRefundTax({ ...base, state: 'CA', stateRate: 0.1 });
    expect(result.net).toBe(result.gross - result.federalTax - result.stateTax);
  });
});
