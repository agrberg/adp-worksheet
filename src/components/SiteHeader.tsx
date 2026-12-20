import { useState } from 'react';
import { readStoredTheme, storeTheme, type Theme } from '../theme/preference.ts';

const systemTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function SiteHeader({ heading = 'ADP Worksheet' }: { heading?: string }) {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme | undefined) ?? readStoredTheme() ?? systemTheme(),
  );
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    storeTheme(next);
    setTheme(next);
  };
  const base = import.meta.env.BASE_URL;
  return (
    <header className="site-header">
      <div className="site-header__bar">
        <h1 className="site-header__wordmark">{heading}</h1>
        <nav className="site-header__nav" aria-label="Site">
          <a href={base}>The Form</a>
          <a href={`${base}docs.html`}>The Instructions</a>
          <a href="https://github.com/agrberg/adp-worksheet">Source code</a>
          <button type="button" className="site-header__toggle" onClick={toggle}>
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </nav>
      </div>
      <p className="site-header__subtitle">A 401(k) nondiscrimination test calculator. Not an IRS form.</p>
    </header>
  );
}
