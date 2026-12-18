export type Theme = 'light' | 'dark';

/** public/theme-init.js reads the same key before the first paint. */
export const THEME_KEY = 'adp-worksheet:theme:v1';

export function readStoredTheme(storage?: Pick<Storage, 'getItem'>): Theme | null {
  try {
    const value = (storage ?? window.localStorage).getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme: Theme, storage?: Pick<Storage, 'setItem'>): void {
  try {
    (storage ?? window.localStorage).setItem(THEME_KEY, theme);
  } catch {
    // A browser that blocks storage still switches the theme for this page.
  }
}
