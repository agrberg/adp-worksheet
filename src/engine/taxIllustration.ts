import { roundToCents } from './numbers.ts';

/** The default federal withholding that this payment typically meets: 10% under IRC 3405(b), unless the person elects out. */
export const TYPICAL_WITHHOLDING_RATE = 0.1;

export interface TaxIllustrationInput {
  /** The refund of the contribution itself, before earnings. */
  contribution: number;
  /** Earnings paid with the refund. Negative for a loss. */
  earnings: number;
  /** Fraction of the contribution that is Roth, from 0 to 1. */
  rothShare: number;
  /** Fraction. */
  federalRate: number;
  /** Fraction. The marginal rate of the state on the taxable part. Zero for a state with no tax on wages. */
  stateRate: number;
  /** True when the state taxed the deferral when it was made, as Pennsylvania does. Then only the earnings are taxed again. */
  stateTaxedDeferral: boolean;
}

export interface TaxIllustration {
  gross: number;
  /** The pre-tax part of the contribution plus all earnings. A loss lowers it, and it never goes below zero. */
  federalTaxable: number;
  federalTax: number;
  typicalWithholding: number;
  stateTaxable: number;
  stateTax: number;
  net: number;
}

const dollars = (value: number): number => Math.round(value);

export function illustrateRefundTax(input: TaxIllustrationInput): TaxIllustration {
  const gross = input.contribution + input.earnings;
  const federalTaxable = Math.max(0, input.contribution * (1 - input.rothShare) + input.earnings);
  const stateTaxable = input.stateTaxedDeferral ? Math.max(0, input.earnings) : federalTaxable;
  const federalTax = federalTaxable * input.federalRate;
  const stateTax = stateTaxable * input.stateRate;
  return {
    gross: dollars(gross),
    federalTaxable: dollars(federalTaxable),
    federalTax: dollars(federalTax),
    typicalWithholding: dollars(federalTaxable * TYPICAL_WITHHOLDING_RATE),
    stateTaxable: dollars(stateTaxable),
    stateTax: dollars(stateTax),
    net: dollars(roundToCents(gross - federalTax - stateTax)),
  };
}
