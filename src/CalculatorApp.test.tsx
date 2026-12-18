/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { CalculatorApp } from './CalculatorApp.tsx';
import { DocsApp } from './docs/DocsApp.tsx';
import { FIELDS } from './help/fields.ts';
import { PRESETS } from './presets/index.ts';
import { encodePlanInputs } from './state/shareLink.ts';
import { PLAN_KEY } from './state/storage.ts';

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
});

const resultStamp = () => document.querySelector('.stamp') as HTMLElement;

async function choosePreset(id: string) {
  await userEvent.selectOptions(screen.getByLabelText('Load an example'), id);
}

test('the calculator page has a title', () => {
  render(<CalculatorApp />);
  expect(screen.getByRole('heading', { level: 1, name: 'ADP Worksheet' })).toBeInTheDocument();
});

test('the docs page has a title', () => {
  render(<DocsApp />);
  expect(screen.getByRole('heading', { level: 1, name: /instructions/i })).toBeInTheDocument();
});

test('all four parts render', () => {
  render(<CalculatorApp />);
  for (const title of ['Plan settings', 'Workforce', 'The worksheet', 'Corrections and remedies']) {
    expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
  }
});

describe('every Part I and Part II field is rendered', () => {
  const ids = (part: 'I' | 'II') => FIELDS.filter((field) => field.part === part).map((field) => field.id);
  const cohortColumns = [
    'cohortLabel',
    'headcount',
    'pay',
    'priorYearPay',
    'newHire',
    'owner',
    'catchUpEligible',
    'participation',
    'deferral',
  ];

  test.each(ids('I'))('Part I field %s', (id) => {
    render(<CalculatorApp />);
    expect(document.querySelector(`[data-field="${id}"]`)).not.toBeNull();
  });

  test.each(ids('II').filter((id) => cohortColumns.includes(id)))('Part II column %s', (id) => {
    render(<CalculatorApp />);
    const field = FIELDS.find((candidate) => candidate.id === id)!;
    expect(screen.getByRole('button', { name: `Help: ${field.label}` })).toBeInTheDocument();
  });

  test.each(ids('II').filter((id) => !cohortColumns.includes(id)))('Part II quick field %s', async (id) => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('tab', { name: 'Quick check' }));
    expect(document.querySelector(`[data-field="${id}"]`)).not.toBeNull();
  });

  test('the column list in this test matches the cohort table', () => {
    const covered = new Set([...cohortColumns, 'quickHceAdp', 'quickNhceAdp']);
    expect(ids('II').every((id) => covered.has(id))).toBe(true);
  });
});

describe('help', () => {
  test('a Part I field links to its docs section', () => {
    render(<CalculatorApp />);
    const field = document.querySelector('[data-field="planYear"]') as HTMLElement;
    expect(within(field).getByRole('link', { name: /instructions/i })).toHaveAttribute(
      'href',
      expect.stringMatching(/docs\.html#plan-year$/),
    );
  });

  test('a column help button opens a popover with the hint and the link, and Escape closes it', async () => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Help: Owner' }));
    const hint = await waitFor(() => {
      const element = document.querySelector('.popover__hint');
      expect(element).not.toBeNull();
      return element as HTMLElement;
    });
    expect(hint).toHaveTextContent(/owns more than 5%/i);
    const links = screen
      .getAllByRole('link', { name: /instructions/i })
      .filter((link) => link.getAttribute('href')?.endsWith('#owners'));
    expect(links.length).toBeGreaterThan(0);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.popover__hint')).toBeNull());
  });

  test('the table has one legend entry per column', () => {
    render(<CalculatorApp />);
    expect(document.querySelectorAll('.legend dt')).toHaveLength(9);
  });

  test('the stylesheet turns the ledger into cards below 800 px', () => {
    const css = readFileSync('src/theme/ledger.css', 'utf8');
    const narrow = css.slice(css.indexOf('@media (max-width: 800px)'));
    expect(narrow).toContain('.cohort-table tbody tr');
    expect(narrow).toContain('display: block');
  });
});

describe('presets and the stamp', () => {
  test.each(PRESETS)('preset $id shows the stamp for $expected', async (preset) => {
    render(<CalculatorApp />);
    await choosePreset(preset.id);
    const word = { pass: 'PASSES', 'deemed-pass': 'PASSES', fail: 'FAILS', exempt: 'EXEMPT' }[preset.expected];
    expect(resultStamp()).toHaveTextContent(word);
    expect(screen.getByText(preset.lesson)).toBeInTheDocument();
  });

  test('a failing plan shows the refund, the QNEC, and the safe harbor table; a passing plan shows headroom', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    expect(screen.getByRole('heading', { name: 'Refund' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Qualified nonelective contribution' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Safe harbor' })).toBeInTheDocument();

    await choosePreset('broad-mix');
    expect(screen.queryByRole('heading', { name: 'Refund' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Qualified nonelective contribution' })).not.toBeInTheDocument();
    expect(screen.getByText(/^The plan passes\./)).toBeInTheDocument();
  });

  test('the refund text never says the HCE ratio meets the limit afterward', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    expect(document.body.textContent).not.toMatch(/after the refund|meets the limit|brings the .* under/i);
  });

  test('a safe harbor plan skips the test and prices the designs', async () => {
    render(<CalculatorApp />);
    await choosePreset('safe-harbor');
    expect(screen.getByText(/so no correction applies/i)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Estimated cost a year' })).toBeInTheDocument();
  });

  test('the worksheet lines match the engine for a known preset', async () => {
    render(<CalculatorApp />);
    await choosePreset('top-paid-off');
    const line = (n: number) => document.querySelector(`[data-line="${n}"] .line-row__value`)!.textContent;
    expect([line(1), line(6), line(7), line(8), line(9)]).toEqual(['2.00%', '4.00%', '6.50%', 'Fails', '-2.50 pts']);
  });
});

describe('editing', () => {
  test('adding a group adds a row, and removing it takes the row away', async () => {
    render(<CalculatorApp />);
    const rows = () => document.querySelectorAll('.cohort-table tbody tr').length;
    const before = rows();
    await userEvent.click(screen.getByRole('button', { name: 'Add a group' }));
    expect(rows()).toBe(before + 1);
    await userEvent.click(screen.getByRole('button', { name: /^Remove group \d+$/ }));
    expect(rows()).toBe(before);
  });

  test('typing a deferral that raises the HCE ADP flips a passing plan to failing', async () => {
    render(<CalculatorApp />);
    await choosePreset('broad-mix');
    expect(resultStamp()).toHaveTextContent('PASSES');
    const box = screen.getByLabelText('Deferral, Directors');
    await userEvent.clear(box);
    await userEvent.type(box, '14');
    expect(resultStamp()).toHaveTextContent('FAILS');
  });

  test('the quick check gives a verdict from two averages', async () => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('tab', { name: 'Quick check' }));
    await userEvent.type(screen.getByLabelText('HCE average deferral'), '7');
    await userEvent.type(screen.getByLabelText('NHCE average deferral'), '4');
    expect(resultStamp()).toHaveTextContent('FAILS');
    expect(screen.getByText(/switch to the workforce tab to see the refund/i)).toBeInTheDocument();
  });

  test('safe harbor selection exempts the plan', async () => {
    render(<CalculatorApp />);
    await userEvent.selectOptions(screen.getByLabelText('Safe harbor design'), 'basic');
    expect(resultStamp()).toHaveTextContent('EXEMPT');
  });
});

describe('storage and links', () => {
  test('changes are saved, and a reload restores them', async () => {
    const first = render(<CalculatorApp />);
    await choosePreset('barbell-low');
    expect(window.localStorage.getItem(PLAN_KEY)).not.toBeNull();
    first.unmount();
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Load an example')).toHaveValue('barbell-low');
  });

  test('a share link in the address wins over saved inputs', () => {
    window.localStorage.setItem(PLAN_KEY, JSON.stringify(PRESETS[0].inputs));
    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Load an example')).toHaveValue(
      'low-participation'.replace('low-participation', PRESETS[2].id),
    );
  });

  test('broken saved data falls back to the first example', () => {
    window.localStorage.setItem(PLAN_KEY, '{oops');
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Load an example')).toHaveValue(PRESETS[0].id);
  });

  test('the share link button asks for the link when the clipboard is blocked', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy share link' }));
    expect(((await screen.findByLabelText('Share link')) as HTMLInputElement).value).toContain('#v=1');
  });
});
