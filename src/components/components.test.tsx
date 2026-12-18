import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Field } from './Field.tsx';
import { LineRow } from './LineRow.tsx';
import { ResultStamp } from './ResultStamp.tsx';
import { SiteHeader } from './SiteHeader.tsx';
import { fieldById } from '../help/fields.ts';

test('a field shows its label, its hint, and a link to its docs section', () => {
  render(<Field id="planYear">{(control) => <input {...control} />}</Field>);
  const field = fieldById('planYear');
  expect(screen.getByLabelText(field.label)).toBeInTheDocument();
  expect(screen.getByText(field.hint, { exact: false })).toBeVisible();
  expect(screen.getByRole('link', { name: /instructions/i })).toHaveAttribute(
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

test('the theme toggle sets and flips the data-theme attribute', async () => {
  render(<SiteHeader />);
  const toggle = within(screen.getByRole('banner')).getByRole('button', { name: /dark mode/i });
  await userEvent.click(toggle);
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(toggle);
  expect(document.documentElement.dataset.theme).toBe('light');
});
