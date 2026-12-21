import type { SectionId } from '../docs/sections.ts';

export type FieldPart = 'I' | 'II' | 'V';

export interface FieldDefinition {
  id: string;
  part: FieldPart;
  label: string;
  /** A shorter name for a column heading. The full label names the box for a screen reader. */
  columnLabel?: string;
  /** One sentence of 140 characters or fewer. */
  hint: string;
  anchor: SectionId;
}

export const FIELDS = [
  {
    id: 'planYear',
    part: 'I',
    label: 'Plan year',
    hint: 'Sets the dollar limits and the HCE pay threshold.',
    anchor: 'plan-year',
  },
  {
    id: 'topPaidGroup',
    part: 'I',
    label: 'Top-paid group election',
    hint: 'An optional rule that counts only the top 20% by pay as HCEs.',
    anchor: 'top-paid-group',
  },
  {
    id: 'safeHarbor',
    part: 'I',
    label: 'Safe harbor design',
    hint: 'Skips the test in return for an employer contribution.',
    anchor: 'safe-harbor',
  },
  {
    id: 'earningsRate',
    part: 'I',
    label: 'Earnings',
    hint: 'Gain or loss on the money if a refund is needed.',
    anchor: 'refund-earnings',
  },
  {
    id: 'rothShare',
    part: 'V',
    label: 'Roth share',
    hint: 'The Roth part of a refund is not taxed. Earnings are.',
    anchor: 'roth-refunds',
  },
  {
    id: 'cohortLabel',
    part: 'II',
    label: 'Group name',
    hint: 'A name for the group of similar employees.',
    anchor: 'cohorts',
  },
  {
    id: 'headcount',
    part: 'II',
    label: 'Headcount',
    hint: 'How many eligible employees fit this row.',
    anchor: 'cohorts',
  },
  {
    id: 'pay',
    part: 'II',
    label: 'Pay',
    hint: 'Pay in the plan year. The test caps it at the compensation limit.',
    anchor: 'compensation-cap',
  },
  {
    id: 'priorYearPay',
    part: 'II',
    label: 'Pay last year',
    columnLabel: 'Last year',
    hint: "Last year's pay. It decides HCE status. Blank means the same as this year.",
    anchor: 'hce-lookback',
  },
  {
    id: 'newHire',
    part: 'II',
    label: 'New hire',
    columnLabel: 'New',
    hint: 'No pay from this employer last year. Such employees are NHCEs by pay.',
    anchor: 'new-hires',
  },
  {
    id: 'owner',
    part: 'II',
    label: 'Owner',
    hint: 'Owns more than 5% of the business. An owner is an HCE at any pay.',
    anchor: 'owners',
  },
  {
    id: 'catchUpEligible',
    part: 'II',
    label: 'Age 50 or older',
    columnLabel: '50+',
    hint: 'Turns 50 this year. Part of a refund can stay in the plan as catch-up.',
    anchor: 'catch-up-treatment',
  },
  {
    id: 'participation',
    part: 'II',
    label: 'Participation',
    hint: 'Share of eligible employees who defer. Non-savers count as 0%.',
    anchor: 'participation',
  },
  {
    id: 'deferral',
    part: 'II',
    label: 'Deferral',
    hint: 'What a participant defers. The test caps it at the deferral limit.',
    anchor: 'deferral-limit',
  },
  {
    id: 'quickHceAdp',
    part: 'II',
    label: 'HCE average deferral',
    hint: 'Average deferral percent of the HCE group.',
    anchor: 'adp-definition',
  },
  {
    id: 'quickNhceAdp',
    part: 'II',
    label: 'NHCE average deferral',
    hint: 'Average deferral percent of the NHCE group.',
    anchor: 'adp-definition',
  },
  {
    id: 'yourPay',
    part: 'V',
    label: 'Your pay',
    hint: "This year's pay determines your ADR.",
    anchor: 'compensation-cap',
  },
  {
    id: 'yourPriorPay',
    part: 'V',
    label: "Last year's pay",
    hint: "Last year's pay determines your HCE status. A new hire had no pay last year.",
    anchor: 'hce-lookback',
  },
  {
    id: 'yourNewHire',
    part: 'V',
    label: 'New hire?',
    hint: 'A new hire had no pay last year.',
    anchor: 'new-hires',
  },
  {
    id: 'yourOwner',
    part: 'V',
    label: 'Owner of more than 5%',
    hint: 'An owner is an HCE at any pay.',
    anchor: 'owners',
  },
  {
    id: 'yourCatchUpEligible',
    part: 'V',
    label: '50 or older by 12/31',
    hint: 'Part of a refund can stay in the plan as catch-up.',
    anchor: 'catch-up-treatment',
  },
  {
    id: 'yourDeferral',
    part: 'V',
    label: 'Your deferral',
    hint: "Counted up to the plan year's deferral limit.",
    anchor: 'deferral-limit',
  },
  {
    id: 'yourFedRate',
    part: 'V',
    label: 'Federal marginal rate',
    hint: 'Refunds are taxed at the marginal rate.',
    anchor: 'refund-tax',
  },
  {
    id: 'yourStateRate',
    part: 'V',
    label: 'State marginal rate',
    hint: "Your state's marginal tax rate.",
    anchor: 'refund-state-tax',
  },
  {
    id: 'yourStateTaxedDeferral',
    part: 'V',
    label: 'Deferrals taxed',
    hint: 'Press the button if your state counts 401(k) deferrals as income, e.g. PA.',
    anchor: 'refund-state-tax',
  },
  {
    id: 'includeMe',
    part: 'V',
    label: 'Include myself in Workforce',
    hint: 'Your numbers join the test. No row appears in Part II.',
    anchor: 'personal-section',
  },
] as const satisfies readonly FieldDefinition[];

export type FieldId = (typeof FIELDS)[number]['id'];

export function columnLabelOf(id: FieldId): string {
  const field: FieldDefinition = fieldById(id);
  return field.columnLabel ?? field.label;
}

export function fieldById(id: FieldId): (typeof FIELDS)[number] {
  return FIELDS.find((field) => field.id === id)!;
}
