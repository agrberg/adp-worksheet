import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { THEME_KEY } from './preference.ts';

const script = readFileSync('public/theme-init.js', 'utf8');
const run = () => new Function(script)();

afterEach(() => {
  delete document.documentElement.dataset.theme;
  window.localStorage.clear();
  vi.restoreAllMocks();
});

test('a saved dark or light theme is applied to the page before it paints', () => {
  window.localStorage.setItem(THEME_KEY, 'dark');
  run();
  expect(document.documentElement.dataset.theme).toBe('dark');
  window.localStorage.setItem(THEME_KEY, 'light');
  run();
  expect(document.documentElement.dataset.theme).toBe('light');
});

test('a value that is not a theme, and blocked storage, leave the page on the system theme', () => {
  window.localStorage.setItem(THEME_KEY, 'neon');
  run();
  expect(document.documentElement.dataset.theme).toBeUndefined();
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(run).not.toThrow();
  expect(document.documentElement.dataset.theme).toBeUndefined();
});
