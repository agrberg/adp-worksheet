import type { SectionId } from '../docs/sections.ts';

export type FieldPart = 'I' | 'II' | 'V';

export interface FieldDefinition {
  id: string;
  part: FieldPart;
  label: string;
  /** One sentence of 140 characters or fewer. */
  hint: string;
  anchor: SectionId;
}

export const FIELDS = [
  {
    id: 'planYear',
    part: 'I',
    label: 'Plan year',
    hint: 'The plan year you test. It sets the dollar limits and the HCE pay threshold.',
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
    hint: 'A plan design that skips the test in return for an employer contribution.',
    anchor: 'safe-harbor',
  },
  {
    id: 'earningsRate',
    part: 'I',
    label: 'Earnings on a refund',
    hint: 'Gain or loss on the money before a refund. It changes the refund, not the test.',
    anchor: 'refund-earnings',
  },
  {
    id: 'rothShare',
    part: 'I',
    label: 'Roth share of deferrals',
    hint: 'Part of deferrals that are Roth. It changes the tax on a refund.',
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
    hint: "Last year's pay. It decides HCE status. Blank means the same as this year.",
    anchor: 'hce-lookback',
  },
  {
    id: 'newHire',
    part: 'II',
    label: 'New hire',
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
  { id: 'yourPay', part: 'V', label: 'Your pay', hint: 'Your pay in the plan year.', anchor: 'compensation-cap' },
  {
    id: 'yourPriorPay',
    part: 'V',
    label: 'Your pay last year',
    hint: 'Your pay last year. Default: the same as this year.',
    anchor: 'hce-lookback',
  },
  {
    id: 'yourNotEmployed',
    part: 'V',
    label: 'No pay last year',
    hint: 'You had no pay from this employer last year.',
    anchor: 'new-hires',
  },
  {
    id: 'yourOwner',
    part: 'V',
    label: 'You are an owner',
    hint: 'You own more than 5% of the business.',
    anchor: 'owners',
  },
  {
    id: 'yourCatchUpEligible',
    part: 'V',
    label: 'You are 50 or older',
    hint: 'You turn 50 this year. Part of a refund can stay in the plan as catch-up.',
    anchor: 'catch-up-treatment',
  },
  {
    id: 'yourDeferral',
    part: 'V',
    label: 'Your deferral',
    hint: 'What you defer in the plan year.',
    anchor: 'deferral-limit',
  },
  {
    id: 'yourFedRate',
    part: 'V',
    label: 'Federal marginal rate',
    hint: 'Your federal marginal rate. It prices the refund tax illustration.',
    anchor: 'refund-tax',
  },
  { id: 'yourState', part: 'V', label: 'State', hint: 'State for the tax illustration.', anchor: 'refund-state-tax' },
  {
    id: 'includeMe',
    part: 'V',
    label: 'Include me in the workforce',
    hint: 'Add you as one extra row in the workforce above.',
    anchor: 'personal-section',
  },
] as const satisfies readonly FieldDefinition[];

export type FieldId = (typeof FIELDS)[number]['id'];

export function fieldById(id: FieldId): (typeof FIELDS)[number] {
  return FIELDS.find((field) => field.id === id)!;
}
