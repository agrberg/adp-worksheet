import { roundToCents } from './numbers.ts';

export type StateCode = 'none' | 'PA' | 'CA';

/** Pennsylvania flat personal income tax rate, tax year 2004 to the present. */
export const PA_RATE = 0.0307;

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
  state: StateCode;
  /** Fraction. Used for California only: Pennsylvania has one flat rate. */
  stateRate: number;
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
  const stateTaxable = input.state === 'PA' ? Math.max(0, input.earnings) : input.state === 'CA' ? federalTaxable : 0;
  const stateRate = input.state === 'PA' ? PA_RATE : input.state === 'CA' ? input.stateRate : 0;
  const federalTax = federalTaxable * input.federalRate;
  const stateTax = stateTaxable * stateRate;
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
