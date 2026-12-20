import { YEAR_LIMITS } from '../engine/index.ts';

export interface Source {
  /** Short label for a citation link. */
  short: string;
  title: string;
  url: string;
}

/** Every page that the docs cite. All are public. */
export const SOURCES = {
  'reg-401k-2': {
    short: '26 CFR 1.401(k)-2',
    title: '26 CFR 1.401(k)-2, ADP test (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.401(k)-2',
  },
  'reg-401k-6': {
    short: '26 CFR 1.401(k)-6',
    title: '26 CFR 1.401(k)-6, definitions (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.401(k)-6',
  },
  'reg-401k-3': {
    short: '26 CFR 1.401(k)-3',
    title: '26 CFR 1.401(k)-3, safe harbor requirements (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.401(k)-3',
  },
  'reg-414q-1t': {
    short: '26 CFR 1.414(q)-1T',
    title:
      '26 CFR 1.414(q)-1T, highly compensated employees, temporary regulation (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.414(q)-1T',
  },
  'reg-414v-1': {
    short: '26 CFR 1.414(v)-1',
    title: '26 CFR 1.414(v)-1, catch-up contributions (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.414(v)-1',
  },
  'reg-402c-2': {
    short: '26 CFR 1.402(c)-2',
    title: '26 CFR 1.402(c)-2, eligible rollover distributions (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/cfr/text/26/1.402(c)-2',
  },
  'irc-401': {
    short: 'IRC 401',
    title: '26 U.S.C. 401, qualified plans (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/uscode/text/26/401',
  },
  'irc-402': {
    short: 'IRC 402',
    title: '26 U.S.C. 402, taxability of beneficiary of employees trust (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/uscode/text/26/402',
  },
  'irc-414': {
    short: 'IRC 414',
    title: '26 U.S.C. 414, definitions and special rules (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/uscode/text/26/414',
  },
  'irc-3405': {
    short: 'IRC 3405',
    title:
      '26 U.S.C. 3405, special rules for pensions, annuities, and certain other deferred income (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/uscode/text/26/3405',
  },
  'irc-4979': {
    short: 'IRC 4979',
    title: '26 U.S.C. 4979, tax on certain excess contributions (Cornell Legal Information Institute)',
    url: 'https://www.law.cornell.edu/uscode/text/26/4979',
  },
  'irs-fix-it': {
    short: 'IRS fix-it guide',
    title: 'IRS, 401(k) plan fix-it guide: the plan failed the 401(k) ADP and ACP nondiscrimination tests',
    url: 'https://www.irs.gov/retirement-plans/401k-plan-fix-it-guide-the-plan-failed-the-401k-adp-and-acp-nondiscrimination-tests',
  },
  'irs-1099r': {
    short: 'IRS Form 1099-R instructions',
    title: 'IRS, Instructions for Forms 1099-R and 5498',
    url: 'https://www.irs.gov/instructions/i1099r',
  },
  'pa-guide': {
    short: 'PA income tax guide, Gross Compensation',
    title: 'Pennsylvania Department of Revenue, Personal Income Tax Guide: Gross Compensation (DSM-12, August 2025)',
    url: 'https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/papersonalincometaxguide/documents/pitguide_grosscompensation.pdf',
  },
  'pa-rate': {
    short: 'PA income tax rates',
    title: 'Pennsylvania Department of Revenue, Personal Income Tax Rates',
    url: 'https://www.pa.gov/agencies/revenue/resources/tax-rates/personal-income-tax-rates',
  },
  'fta-rates': {
    short: 'FTA state income tax rates',
    title: 'Federation of Tax Administrators, State Individual Income Tax Rates (tax year 2026)',
    url: 'https://taxadmin.org/tax-rates-new/',
  },
  'ca-17501': {
    short: 'Cal. R&TC 17501',
    title: 'California Revenue and Taxation Code section 17501',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17501',
  },
  'ca-17085': {
    short: 'Cal. R&TC 17085',
    title: 'California Revenue and Taxation Code section 17085',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17085',
  },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

/** The IRS notice of each plan year, read from the year tables. */
export const NOTICES = YEAR_LIMITS.map((limits) => ({ year: limits.year, ...limits.source }));
