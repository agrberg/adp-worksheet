import { YEAR_LIMITS } from '../engine/index.ts';

const newestYear = YEAR_LIMITS[0].year;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>Education, not tax or legal advice. Not an IRS form. All math runs in your browser.</p>
      <p>Dollar limits reviewed through plan year {newestYear}.</p>
    </footer>
  );
}
