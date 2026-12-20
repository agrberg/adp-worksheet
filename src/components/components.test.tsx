import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { Field } from './Field.tsx';
import { LineRow } from './LineRow.tsx';
import { ResultStamp } from './ResultStamp.tsx';
import { topPaidReadout } from './partIText.ts';
import { SiteHeader } from './SiteHeader.tsx';
import { fieldById } from '../help/fields.ts';
import { readStoredTheme, storeTheme, THEME_KEY } from '../theme/preference.ts';

test('a field shows its label, its hint, and a link to its docs section', () => {
  render(<Field id="planYear">{(control) => <input {...control} />}</Field>);
  const field = fieldById('planYear');
  expect(screen.getByLabelText(field.label)).toBeInTheDocument();
  expect(screen.getByText(field.hint, { exact: false })).toBeVisible();
  expect(screen.getByRole('link', { name: /more/i })).toHaveAttribute(
    'href',
    expect.stringMatching(/docs\.html#plan-year$/),
  );
});

test('a field links its input to the hint, and to the error only when there is one', () => {
  const { rerender } = render(<Field id="pay">{(control) => <input {...control} />}</Field>);
  const input = screen.getByLabelText(fieldById('pay').label);
  expect(input.getAttribute('aria-describedby')).not.toContain('error');
  expect(screen.queryByText('Enter a number.')).not.toBeInTheDocument();

  rerender(
    <Field id="pay" error="Enter a number.">
      {(control) => <input {...control} />}
    </Field>,
  );
  const errorId = input.getAttribute('aria-describedby')!.split(' ')[1];
  expect(document.getElementById(errorId)).toHaveTextContent('Enter a number.');
});

test.each([
  ['pass', 'PASSES'],
  ['deemed-pass', 'PASSES'],
  ['fail', 'FAILS'],
  ['exempt', 'EXEMPT'],
] as const)('the stamp for %s says %s in a status region', (status, word) => {
  render(<ResultStamp status={status} margin="Margin text." />);
  const stamp = screen.getByRole('status');
  expect(stamp).toHaveTextContent(word);
  expect(stamp).toHaveTextContent('Margin text.');
  expect(stamp).not.toHaveTextContent(word === 'PASSES' ? 'FAILS' : 'PASSES');
});

test('a line row links its label to the matching line section', () => {
  render(<LineRow line={6} label="HCE limit" value="5.25%" />);
  expect(screen.getByRole('link', { name: 'HCE limit' })).toHaveAttribute(
    'href',
    expect.stringMatching(/docs\.html#line-6$/),
  );
});

describe('the theme toggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  const toggle = (name: RegExp) => within(screen.getByRole('banner')).getByRole('button', { name });

  test('sets the theme, names the other theme on the button, and flips back', async () => {
    render(<SiteHeader />);
    await userEvent.click(toggle(/^dark mode$/i));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(toggle(/^light mode$/i));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(toggle(/^dark mode$/i)).toBeInTheDocument();
  });

  test('saves the choice, and a new page starts with it', async () => {
    const first = render(<SiteHeader />);
    await userEvent.click(toggle(/^dark mode$/i));
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');
    first.unmount();
    delete document.documentElement.dataset.theme;
    render(<SiteHeader />);
    expect(toggle(/^light mode$/i)).toBeInTheDocument();
  });

  test('ignores a saved value that is not a theme', () => {
    window.localStorage.setItem(THEME_KEY, 'purple');
    expect(readStoredTheme()).toBeNull();
  });

  test('still switches when storage throws', () => {
    expect(() =>
      storeTheme('dark', {
        setItem: () => {
          throw new Error('blocked');
        },
      }),
    ).not.toThrow();
  });

  test.each(['index.html', 'docs.html'])(
    '%s loads the early theme script, and the script reads the same key',
    (page) => {
      expect(readFileSync(page, 'utf8')).toContain('<script src="/theme-init.js"></script>');
      expect(readFileSync('public/theme-init.js', 'utf8')).toContain(`'${THEME_KEY}'`);
    },
  );
});

describe('the top-paid readout', () => {
  const summary = { employees: 50, size: 10, cutoffPay: 260_000, splitsAtCutoff: false, withoutPay: 0 };

  test('names the group size, the head count, and the lowest pay in the group', () => {
    expect(topPaidReadout(summary)).toBe('The top 20% is 10 of 50 people: pay last year of $260,000 or more.');
  });

  test('says when 20% rounds down to nobody', () => {
    expect(topPaidReadout({ ...summary, employees: 4, size: 0, cutoffPay: null })).toBe(
      '20% of 4 people rounds down to 0, so nobody is in the top-paid group.',
    );
  });

  test('says how many hired this year are left out, in the singular and the plural', () => {
    expect(topPaidReadout({ ...summary, withoutPay: 1 })).toMatch(/1 hired this year is not counted\.$/);
    expect(topPaidReadout({ ...summary, withoutPay: 3 })).toMatch(/3 hired this year are not counted\.$/);
  });

  test('says when people at the cutoff pay are split, and stays silent when they are not', () => {
    expect(topPaidReadout({ ...summary, splitsAtCutoff: true })).toContain('Some people at that pay are in the group');
    expect(topPaidReadout(summary)).not.toContain('Some people');
  });
});
