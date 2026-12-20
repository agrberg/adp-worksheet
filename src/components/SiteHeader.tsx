import { SiteHeader as LedgerSiteHeader, ThemeToggle } from 'ledger-theme';

export function SiteHeader({ heading = 'ADP Worksheet' }: { heading?: string }) {
  const base = import.meta.env.BASE_URL;
  return (
    <LedgerSiteHeader heading={heading} subtitle="A 401(k) nondiscrimination test calculator. Not an IRS form.">
      <a href={base}>The Form</a>
      <a href={`${base}docs.html`}>The Instructions</a>
      <a href="https://github.com/agrberg/adp-worksheet">Source code</a>
      <ThemeToggle />
    </LedgerSiteHeader>
  );
}
