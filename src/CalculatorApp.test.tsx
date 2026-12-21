/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CalculatorApp } from './CalculatorApp.tsx';
import { DocsApp } from './docs/DocsApp.tsx';
import { FIELDS, columnLabelOf, fieldById, type FieldId } from './help/fields.ts';
import { PRESETS } from './presets/index.ts';
import { encodePlanInputs } from './state/shareLink.ts';
import { normalizePlanInputs } from './state/normalize.ts';
import { PERSONAL_KEY, defaultPersonalInputs } from './state/personal.ts';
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
    expect(screen.getByRole('button', { name: columnLabelOf(field.id as FieldId) })).toBeInTheDocument();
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
    expect(within(field).getByRole('link', { name: /more/i })).toHaveAttribute(
      'href',
      expect.stringMatching(/docs\.html#plan-year$/),
    );
  });

  test('a column heading opens a popover with the hint and the link, and Escape closes it', async () => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Owner' }));
    const hint = await waitFor(() => {
      const element = document.querySelector('.popover__hint');
      expect(element).not.toBeNull();
      return element as HTMLElement;
    });
    expect(hint).toHaveTextContent(/owns more than 5%/i);
    const links = screen
      .getAllByRole('link', { name: /more/i })
      .filter((link) => link.getAttribute('href')?.endsWith('#owners'));
    expect(links.length).toBeGreaterThan(0);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.popover__hint')).toBeNull());
  });

  test('hovering a column heading shows its help without taking focus, and moving away hides it', async () => {
    render(<CalculatorApp />);
    const box = screen.getAllByLabelText(/^Headcount, /)[0];
    box.focus();
    await userEvent.hover(screen.getByRole('button', { name: 'Owner' }));
    await waitFor(() => expect(document.querySelector('.popover__hint')).toHaveTextContent(/owns more than 5%/i));
    expect(box).toHaveFocus();
    await userEvent.unhover(screen.getByRole('button', { name: 'Owner' }));
    await waitFor(() => expect(document.querySelector('.popover__hint')).toBeNull());
  });

  test('a click keeps the help open after the pointer leaves, and a second click closes it', async () => {
    render(<CalculatorApp />);
    const heading = screen.getByRole('button', { name: 'Owner' });
    await userEvent.click(heading);
    await userEvent.unhover(heading);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(document.querySelector('.popover__hint')).not.toBeNull();
    await userEvent.click(heading);
    await waitFor(() => expect(document.querySelector('.popover__hint')).toBeNull());
  });

  test('the table has no text legend below it, and the Status column shows the status and the ratio, without the word ADR', () => {
    render(<CalculatorApp />);
    expect(document.querySelector('.legend')).toBeNull();
    const status = within(document.querySelector('.cohort-table tbody tr') as HTMLElement).getByText(/^(HCE|NHCE)$/);
    expect(status.closest('td')).toHaveTextContent(/^(HCE|NHCE) \d+\.\d{2}%$/);
  });

  describe('in the stacked cards', () => {
    const originalMatchMedia = window.matchMedia;
    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        matches: query.includes('max-width: 800px'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as unknown as typeof window.matchMedia;
    });
    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    test('each row label opens the help and the heading row has no help buttons', async () => {
      render(<CalculatorApp />);
      const row = document.querySelector('.cohort-table tbody tr') as HTMLElement;
      expect(
        within(document.querySelector('.cohort-table thead') as HTMLElement).queryAllByRole('button'),
      ).toHaveLength(0);
      expect(row.querySelector('.cell-help')).toBeNull();
      await userEvent.click(within(row).getByRole('button', { name: 'Headcount' }));
      expect(await screen.findByText(fieldById('headcount').hint)).toBeInTheDocument();
    });

    test('the checkbox cells and the remove button have their own classes', () => {
      render(<CalculatorApp />);
      const row = document.querySelector('.cohort-table tbody tr') as HTMLElement;
      expect(row.querySelectorAll('td.check-cell')).toHaveLength(3);
      expect(row.querySelector('td.remove-cell button[data-remove]')).not.toBeNull();
      expect(within(row).getByText('Status')).toBeInTheDocument();
    });
  });

  test('the stylesheet puts the checkbox before its label and the remove button in the top right corner', () => {
    const css = readFileSync('src/theme/ledger.css', 'utf8');
    const narrow = css.slice(css.indexOf('@media (max-width: 800px)'));
    expect(narrow).toMatch(/\.check-cell input \{\s*order: 1;/);
    expect(narrow).toMatch(
      /\.cohort-table td\.remove-cell \{\s*position: absolute;\s*top: 0\.25rem;\s*right: 0\.25rem;/,
    );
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
    expect([line(1), line(6), line(7), line(8), line(9)]).toEqual(['2.00%', '4.00%', '12.56%', 'Fails', '-8.56 pts']);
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

  test('typing a lower NHCE deferral flips a passing plan to failing', async () => {
    render(<CalculatorApp />);
    await choosePreset('broad-mix');
    expect(resultStamp()).toHaveTextContent('PASSES');
    const box = screen.getByLabelText('Deferral, Support staff');
    await userEvent.clear(box);
    await userEvent.type(box, '1');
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

const partFive = () => document.querySelector('[data-field="yourPay"]')!.closest('section') as HTMLElement;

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

  test('a first edit to Part V after opening a full link also saves the linked plan', async () => {
    window.location.hash = encodePlanInputs(PRESETS[2].inputs, { ...defaultPersonalInputs(), yourPay: 99000 });
    const first = render(<CalculatorApp />);
    await userEvent.type(within(partFive()).getByLabelText('Your deferral'), '1');
    first.unmount();
    expect(window.location.hash).toBe('');
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Load an example')).toHaveValue(PRESETS[2].id);
    expect(within(partFive()).getByLabelText('Your pay')).toHaveValue('99000');
  });

  test('a first edit to the plan after opening a full link also saves the linked Part V', async () => {
    window.location.hash = encodePlanInputs(PRESETS[2].inputs, { ...defaultPersonalInputs(), yourPay: 99000 });
    const first = render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a group' }));
    first.unmount();
    render(<CalculatorApp />);
    expect(within(partFive()).getByLabelText('Your pay')).toHaveValue('99000');
  });

  test('a plan-only link does not replace the saved Part V, and a plan edit keeps it', async () => {
    window.localStorage.setItem(PERSONAL_KEY, JSON.stringify({ ...defaultPersonalInputs(), yourPay: 77000 }));
    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    const first = render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a group' }));
    first.unmount();
    render(<CalculatorApp />);
    expect(within(partFive()).getByLabelText('Your pay')).toHaveValue('77000');
  });

  test('broken saved data falls back to the first example', () => {
    window.localStorage.setItem(PLAN_KEY, '{oops');
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Load an example')).toHaveValue(PRESETS[0].id);
  });

  test('a share link button says Copied in place, announces it, and leaves the other button alone', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<CalculatorApp />);
    expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    expect(await screen.findByRole('button', { name: 'Copied' })).toHaveAttribute('data-copied', 'true');
    expect(screen.getByRole('button', { name: 'Copy link without Part V' })).not.toHaveAttribute('data-copied');
    expect(screen.getByRole('button', { name: 'Copied' })).not.toHaveAttribute('aria-pressed');
    expect(within(document.querySelector('.share') as HTMLElement).getByRole('status')).toHaveTextContent(
      'Link copied',
    );
    expect(writeText).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText('Share link')).toBeNull();
  });

  test('Copied turns back into the original label after two seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.resolve() },
      });
      render(<CalculatorApp />);
      await userEvent.click(screen.getByRole('button', { name: 'Copy share link' }));
      expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(1900));
      expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Copy share link' })).toBeInTheDocument();
      expect(within(document.querySelector('.share') as HTMLElement).getByRole('status')).toBeEmptyDOMElement();
    } finally {
      vi.useRealTimers();
    }
  });

  test('a blocked clipboard never says Copied', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy share link' }));
    await screen.findByLabelText('Share link');
    expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull();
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

describe('Part V', () => {
  const lineValue = (n: number) => document.querySelector(`[data-line="${n}"] .line-row__value`)!.textContent;
  const typeInto = async (label: string, text: string) => {
    const box = screen.getByLabelText(label);
    await userEvent.clear(box);
    await userEvent.type(box, text);
  };

  test.each(FIELDS.filter((field) => field.part === 'V').map((field) => field.id))('field %s is rendered', (id) => {
    render(<CalculatorApp />);
    expect(document.querySelector(`[data-field="${id}"]`)).not.toBeNull();
  });

  test('asks for a pay before it shows a status', () => {
    render(<CalculatorApp />);
    expect(screen.getByText('Enter your pay to see your status.')).toBeInTheDocument();
  });

  test('an owner sees the HCE status with the owner reason', async () => {
    render(<CalculatorApp />);
    await typeInto('Your pay', '50000');
    await userEvent.click(screen.getByLabelText('Owner of more than 5%'));
    expect(screen.getByText(/^You are/, { selector: 'p' })).toHaveTextContent('HCE');
    expect(screen.getByText(/own more than 5% of the business/i, { selector: 'li' })).toBeInTheDocument();
  });

  test('an HCE in a failing plan sees a refund and a tax illustration, and an NHCE sees neither', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    await typeInto('Your pay', '250000');
    await typeInto('Your deferral', '9');
    expect(screen.getByRole('heading', { name: 'Your estimated refund' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tax illustration' })).toBeInTheDocument();

    await typeInto('Your pay', '40000');
    expect(screen.queryByRole('heading', { name: 'Your estimated refund' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tax illustration' })).not.toBeInTheDocument();
    expect(screen.getByText(/Refunds go only to HCEs; your deferrals help the plan pass\./)).toBeInTheDocument();
  });

  test('without a refund the tax illustration keeps its place as dashes that nothing can focus or read', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    await typeInto('Your pay', '250000');
    await typeInto('Your deferral', '9');
    const half = () => document.querySelector('.result-split__half--empty');
    expect(half()).toBeNull();

    await typeInto('Your pay', '40000');
    expect(half()).not.toBeNull();
    expect(half()).toHaveAttribute('aria-hidden', 'true');
    expect(half()).toHaveAttribute('inert');
    expect(half()?.querySelectorAll('td')).toHaveLength(6);
    expect([...half()!.querySelectorAll('td')].every((cell) => cell.textContent === '—')).toBe(true);
  });

  test('the tax illustration reads the Roth share and the tax rates as percents', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    await typeInto('Roth share', '50');
    await typeInto('Your pay', '250000');
    await typeInto('Your deferral', '9');
    await typeInto('State marginal rate', '8');
    const dollars = (row: RegExp) =>
      Number(
        within(screen.getByRole('row', { name: row }))
          .getByRole('cell')
          .textContent!.replace(/[$,]/g, ''),
      );
    const gross = dollars(/Gross refund/);
    const taxable = dollars(/Taxable part, federal/);
    expect(taxable).toBeGreaterThan(0);
    expect(taxable).toBeLessThan(gross);
    expect(Math.abs(dollars(/Federal tax at your rate/) - taxable * 0.22)).toBeLessThanOrEqual(1);
    expect(Math.abs(dollars(/State tax/) - taxable * 0.08)).toBeLessThanOrEqual(1);
  });

  test('turning the switch off leaves the worksheet as it was without you', async () => {
    render(<CalculatorApp />);
    await choosePreset('broad-mix');
    const without = lineValue(1);
    await typeInto('Your pay', '60000');
    await typeInto('Your deferral', '12');
    expect(lineValue(1)).not.toBe(without);
    await userEvent.click(screen.getByLabelText('Include myself in Workforce'));
    expect(lineValue(1)).toBe(without);
  });

  test('your numbers reach only the share link that includes Part V, never the plan storage, and they are saved apart', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
    render(<CalculatorApp />);
    await choosePreset(PRESETS[1].id);
    await typeInto('Your pay', '123457');
    await typeInto('Your deferral', '7.77');
    const copied = async (name: string) => {
      await userEvent.click(screen.getByRole('button', { name }));
      return ((await screen.findByLabelText('Share link')) as HTMLInputElement).value;
    };
    const withoutPartV = await copied('Copy link without Part V');
    expect(withoutPartV).not.toMatch(/123457|7\.77|[?&#]u=/);
    const full = await copied('Copy share link');
    expect(full).toMatch(/up=123457/);
    expect(full).toMatch(/ud=7\.77/);
    expect(window.localStorage.getItem(PLAN_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(PLAN_KEY)).not.toMatch(/123457|7\.77|You/);
    expect(window.localStorage.getItem('adp-worksheet:personal:v1')).toContain('123457');
  });

  test('opening a full share link fills Part V, and keeps the numbers that the browser saved', async () => {
    window.localStorage.setItem('adp-worksheet:personal:v1', JSON.stringify({ yourPay: 55000 }));
    window.location.hash = encodePlanInputs(PRESETS[2].inputs, { ...defaultPersonalInputs(), yourPay: 99000 });
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Your pay')).toHaveValue('99000');
    expect(JSON.parse(window.localStorage.getItem('adp-worksheet:personal:v1')!).yourPay).toBe(55000);
  });

  test('opening a link without Part V leaves the saved Part V alone', () => {
    window.localStorage.setItem('adp-worksheet:personal:v1', JSON.stringify({ yourPay: 55000 }));
    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Your pay')).toHaveValue('55000');
  });

  test('your numbers come back after a reload, and Clear my data removes them', async () => {
    const first = render(<CalculatorApp />);
    await typeInto('Your pay', '88000');
    first.unmount();
    render(<CalculatorApp />);
    expect(screen.getByLabelText('Your pay')).toHaveValue('88000');
    await userEvent.click(screen.getByRole('button', { name: 'Clear my data' }));
    expect(screen.getByLabelText('Your pay')).toHaveValue('0');
    expect(window.localStorage.getItem('adp-worksheet:personal:v1')).toBeNull();
  });
});

describe('opening a link, clearing, and typing', () => {
  const retype = async (label: string, text: string) => {
    const box = screen.getByLabelText(label, { exact: true });
    await userEvent.clear(box);
    await userEvent.type(box, text);
  };

  test('opening a share link does not overwrite the saved plan until the first edit, which also clears the link', async () => {
    const saved = JSON.stringify(normalizePlanInputs(PRESETS[0].inputs));
    window.localStorage.setItem(PLAN_KEY, saved);
    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    render(<CalculatorApp />);
    expect(window.localStorage.getItem(PLAN_KEY)).toBe(saved);
    expect(window.location.hash).not.toBe('');

    await choosePreset(PRESETS[3].id);
    expect(window.location.hash).toBe('');
    expect(window.localStorage.getItem(PLAN_KEY)).not.toBe(saved);
  });

  test('a browser that allows storage shows no storage notice', () => {
    render(<CalculatorApp />);
    expect(screen.queryByText(/blocks site storage/)).toBeNull();
  });

  test('a link that this version cannot read says so, and a readable link or no link says nothing', () => {
    window.location.hash = '#v=9&c=x';
    const unreadable = render(<CalculatorApp />);
    expect(screen.getByText(/not a share link that this version reads/)).toBeInTheDocument();
    unreadable.unmount();

    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    const readable = render(<CalculatorApp />);
    expect(screen.queryByText(/not a share link/)).toBeNull();
    readable.unmount();

    window.location.hash = '';
    render(<CalculatorApp />);
    expect(screen.queryByText(/not a share link/)).toBeNull();
  });

  test('Clear my data also removes the stored plan and returns to the first example', async () => {
    render(<CalculatorApp />);
    await choosePreset(PRESETS[3].id);
    expect(window.localStorage.getItem(PLAN_KEY)).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Clear my data' }));
    expect(window.localStorage.getItem(PLAN_KEY)).toBeNull();
    expect(screen.getByLabelText('Load an example')).toHaveValue(PRESETS[0].id);
  });

  test('Clear my data also removes a share link that the visitor has not edited', async () => {
    window.location.hash = encodePlanInputs(PRESETS[2].inputs);
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear my data' }));
    expect(window.location.hash).toBe('');
  });

  test('a browser that blocks storage still loads the page and says that changes will not be kept', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    try {
      render(<CalculatorApp />);
      expect(screen.getByText(/blocks site storage/)).toBeInTheDocument();
    } finally {
      vi.restoreAllMocks();
    }
  });

  test('a number with a dollar sign and commas reads as the number, and letters cannot be typed', async () => {
    render(<CalculatorApp />);
    await retype('Your pay', '$85,000');
    expect(JSON.parse(window.localStorage.getItem('adp-worksheet:personal:v1')!).yourPay).toBe(85_000);
    expect(screen.getByLabelText('Your pay', { exact: true })).not.toHaveAttribute('aria-invalid');

    await retype('Your pay', 'lots');
    const box = screen.getByLabelText('Your pay', { exact: true });
    expect(box).toHaveValue('');
    expect(box).not.toHaveAttribute('aria-invalid');
  });

  test('removing a group moves the focus to the next Remove button, and to Add a group after the last one', async () => {
    render(<CalculatorApp />);
    const count = screen.getAllByRole('button', { name: /^Remove / }).length;
    await userEvent.click(screen.getAllByRole('button', { name: /^Remove / })[0]);
    expect(document.activeElement).toBe(screen.getAllByRole('button', { name: /^Remove / })[0]);
    for (let left = count - 1; left > 0; left--) {
      await userEvent.click(screen.getAllByRole('button', { name: /^Remove / })[0]);
    }
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add a group' }));
  });

  test('a group whose whole excess stays in the plan as catch-up still has a row in the refund table', async () => {
    const link = (catchUpEligible: boolean) =>
      encodePlanInputs(
        normalizePlanInputs({
          cohorts: [
            {
              label: 'Founders',
              headcount: 1,
              pay: 200_000,
              catchUpEligible,
              deferral: 15_000,
              deferralUnit: 'dollars',
            },
            { label: 'Staff', headcount: 10, pay: 50_000, deferral: 3 },
          ],
        }),
      );
    window.location.hash = link(true);
    const first = render(<CalculatorApp />);
    const refunds = () => within(screen.getByRole('heading', { level: 2, name: /Corrections/ }).closest('section')!);
    const row = refunds().getByRole('rowheader', { name: 'Founders' }).closest('tr')!;
    expect(within(row).getAllByRole('cell').at(-1)).not.toHaveTextContent(/^\$0 /);
    first.unmount();

    window.location.hash = link(false);
    render(<CalculatorApp />);
    expect(refunds().getByRole('rowheader', { name: 'Founders' })).toBeInTheDocument();
  });
});

describe('the deferral of a new group', () => {
  test('starts as 5 percent, switches to the year limit in dollars when the group becomes an HCE, and keeps a typed number', async () => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a group' }));
    const deferral = screen.getByLabelText(/^Deferral, group \d+$/);
    const unit = screen.getByLabelText(/^Deferral unit, group \d+$/);
    expect(deferral).toHaveValue('5');
    expect(unit).toHaveValue('percent');
    await userEvent.click(screen.getByLabelText(/^Owner, group \d+$/));
    expect(deferral).toHaveValue('24500');
    expect(unit).toHaveValue('dollars');
    await userEvent.click(screen.getByLabelText(/^Owner, group \d+$/));
    expect(deferral).toHaveValue('5');
    expect(unit).toHaveValue('percent');
    await userEvent.clear(deferral);
    await userEvent.type(deferral, '8');
    await userEvent.click(screen.getByLabelText(/^Owner, group \d+$/));
    expect(deferral).toHaveValue('8');
    expect(unit).toHaveValue('percent');
  });
});

describe('a new hire in the Workforce table', () => {
  test('cannot have pay last year, and the box works again when the row is no longer a new hire', async () => {
    render(<CalculatorApp />);
    const priorPay = screen.getAllByLabelText(/^Pay last year, /)[0];
    const newHire = screen.getAllByLabelText(/^New hire, /)[0];
    expect(priorPay).toBeEnabled();
    await userEvent.click(newHire);
    expect(priorPay).toBeDisabled();
    await userEvent.click(newHire);
    expect(priorPay).toBeEnabled();
  });

  test('the headings are short, and the boxes keep the full names', () => {
    render(<CalculatorApp />);
    expect(screen.getByRole('button', { name: 'Last year' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '50+' })).toBeInTheDocument();
    expect(screen.getAllByLabelText(/^Age 50 or older, /).length).toBeGreaterThan(0);
  });
});

describe('the top-paid readout on the page', () => {
  const readout = () => document.querySelector('.field-readout');

  test('shows only while the election is on, and follows the workforce', async () => {
    render(<CalculatorApp />);
    expect(readout()).toBeNull();
    await choosePreset('top-paid-on');
    expect(readout()).toHaveTextContent('The top 20% is 10 of 50 people: pay last year of $260,000 or more.');
    await choosePreset('top-paid-off');
    expect(readout()).toBeNull();
  });

  test('goes away in quick-check mode, which has no groups of people', async () => {
    render(<CalculatorApp />);
    await choosePreset('top-paid-on');
    await userEvent.click(screen.getByRole('tab', { name: 'Quick check' }));
    expect(readout()).toBeNull();
  });
});

describe('Part I layout', () => {
  test('three settings share one row, and Top-paid sits on its own line with its readout beside it', async () => {
    render(<CalculatorApp />);
    const grid = document.querySelector('.field-grid--settings') as HTMLElement;
    expect([...grid.children].map((cell) => (cell as HTMLElement).dataset.field)).toEqual([
      'planYear',
      'safeHarbor',
      'earningsRate',
    ]);
    const split = document.querySelector('.field-split') as HTMLElement;
    expect(split.querySelector('[data-field="topPaidGroup"]')).not.toBeNull();
    expect(split.querySelector('.field-readout')).toBeNull();
    await choosePreset('top-paid-on');
    expect(split.querySelector('.field-readout')).not.toBeNull();
    expect(grid.querySelector('.field-readout')).toBeNull();
  });
});

describe('Part V layout', () => {
  test('Hired this year disables the last year pay box and keeps it in place, and clearing it enables the box again', async () => {
    render(<CalculatorApp />);
    const box = () => within(partFive()).getByLabelText('Your pay last year');
    expect(box()).toBeEnabled();
    await userEvent.click(within(partFive()).getByLabelText('Hired this year?'));
    expect(box()).toBeDisabled();
    expect(box()).toHaveValue('');
    expect(box()).toHaveAttribute('placeholder', 'n/a');
    await userEvent.click(within(partFive()).getByLabelText('Hired this year?'));
    expect(box()).toBeEnabled();
  });

  test('a pay typed last year comes back after Hired this year is cleared', async () => {
    render(<CalculatorApp />);
    await userEvent.type(within(partFive()).getByLabelText('Your pay last year'), '70000');
    await userEvent.click(within(partFive()).getByLabelText('Hired this year?'));
    await userEvent.click(within(partFive()).getByLabelText('Hired this year?'));
    expect(within(partFive()).getByLabelText('Your pay last year')).toHaveValue('70000');
  });

  test('a pair shares one cell with one hint and one link', () => {
    render(<CalculatorApp />);
    for (const [first, second] of [
      ['yourNotEmployed', 'yourPriorPay'],
      ['yourStateRate', 'yourStateTaxedDeferral'],
    ] as const) {
      const cell = partFive().querySelector(`[data-field="${first}"]`)!.parentElement as HTMLElement;
      expect(cell).toHaveClass('field--group');
      expect(cell.querySelector(`[data-field="${second}"]`)).not.toBeNull();
      expect(cell.querySelectorAll('.field__hint')).toHaveLength(1);
      expect(within(cell).getAllByRole('link', { name: 'More →' })).toHaveLength(1);
    }
  });

  test('the last row holds Owner, 50 or older and Include myself, each in its own cell with its own hint and link', () => {
    render(<CalculatorApp />);
    for (const id of ['yourOwner', 'yourCatchUpEligible', 'includeMe']) {
      const cell = partFive().querySelector(`[data-field="${id}"]`) as HTMLElement;
      expect(cell.parentElement).toHaveClass('field-grid');
      expect(cell.querySelectorAll('.field__hint')).toHaveLength(1);
      expect(within(cell).getAllByRole('link', { name: 'More →' })).toHaveLength(1);
    }
  });

  test('the cells run: pay, deferral, last year; federal, state, Roth; then the three checkboxes', () => {
    render(<CalculatorApp />);
    const order = [...partFive().querySelectorAll('.field-grid > *')].map(
      (cell) =>
        (cell as HTMLElement).dataset.field ?? (cell.querySelector('[data-field]') as HTMLElement).dataset.field,
    );
    expect(order).toEqual([
      'yourPay',
      'yourDeferral',
      'yourNotEmployed',
      'yourFedRate',
      'yourStateRate',
      'rothShare',
      'yourOwner',
      'yourCatchUpEligible',
      'includeMe',
    ]);
  });

  test('Include myself adds you to the test without adding a row to the Workforce table', async () => {
    render(<CalculatorApp />);
    await choosePreset('broad-mix');
    const rows = () => document.querySelectorAll('.cohort-table tbody tr').length;
    const before = rows();
    await userEvent.type(within(partFive()).getByLabelText('Your pay'), '500000');
    expect(rows()).toBe(before);
    expect(within(partFive()).getByLabelText('Include myself in Workforce')).toBeChecked();
  });

  test('ticking the state box leaves the state rate box in use', async () => {
    render(<CalculatorApp />);
    await userEvent.click(within(partFive()).getByLabelText('State taxes 401(k) deferrals'));
    expect(within(partFive()).getByLabelText('State marginal rate')).toBeEnabled();
  });
});

describe('the examples follow the plan year', () => {
  const hceDeferrals = () => screen.getAllByLabelText(/^Deferral, /).map((box) => (box as HTMLInputElement).value);

  test('loading an example keeps the chosen plan year and maxes out the HCE groups at that year', async () => {
    render(<CalculatorApp />);
    await userEvent.selectOptions(screen.getByLabelText('Plan year'), '2027');
    await choosePreset('low-participation');
    expect(screen.getByLabelText('Plan year')).toHaveValue('2027');
    expect(hceDeferrals()).toEqual(['4', '5', '25500', '25500']);
    expect(screen.getByLabelText('Load an example')).toHaveValue('low-participation');
  });

  test('changing the plan year moves a maxed-out group and leaves a typed number', async () => {
    render(<CalculatorApp />);
    await choosePreset('low-participation');
    await userEvent.selectOptions(screen.getByLabelText('Plan year'), '2025');
    expect(hceDeferrals()).toEqual(['4', '5', '23500', '23500']);
    const executives = screen.getAllByLabelText(/^Deferral, /)[2];
    await userEvent.clear(executives);
    await userEvent.type(executives, '10000');
    await userEvent.selectOptions(screen.getByLabelText('Plan year'), '2026');
    expect(hceDeferrals()).toEqual(['4', '5', '10000', '24500']);
  });
});

describe('the Workforce table for a new hire', () => {
  test('shows no last year pay for a new hire, and shows it again when New is cleared', async () => {
    render(<CalculatorApp />);
    const box = () => screen.getAllByLabelText(/^Pay last year, /)[0] as HTMLInputElement;
    await userEvent.type(box(), '123');
    await userEvent.click(screen.getAllByLabelText(/^New hire, /)[0]);
    expect(box()).toBeDisabled();
    expect(box()).toHaveValue('');
    expect(box()).toHaveAttribute('placeholder', 'n/a');
    await userEvent.click(screen.getAllByLabelText(/^New hire, /)[0]);
    expect(box()).toBeEnabled();
    expect(box()).toHaveValue('123');
  });

  test('the Status ratio sits in its own right-aligned element', () => {
    render(<CalculatorApp />);
    const cell = document.querySelector('td.status-cell .ledger-status') as HTMLElement;
    expect(cell.querySelector('strong')).not.toBeNull();
    expect(cell.querySelector('.ledger-ratio')).toHaveTextContent(/^\d+\.\d\d%$/);
  });
});

describe('units beside the number', () => {
  test.each([
    ['Earnings', '%'],
    ['Roth share', '%'],
    ['State marginal rate', '%'],
    ['Your pay', '$'],
  ])('%s shows %s in the box and not in its label', (label, unit) => {
    render(<CalculatorApp />);
    expect(screen.getByLabelText(label, { exact: true }).parentElement).toHaveTextContent(unit);
    expect(screen.queryByText(new RegExp(`^${label}\\s*[%$]`))).toBeNull();
  });

  test('the quick check boxes show % and a text box does not', async () => {
    render(<CalculatorApp />);
    await userEvent.click(screen.getByRole('tab', { name: 'Quick check' }));
    for (const label of ['HCE average deferral', 'NHCE average deferral']) {
      expect(screen.getByLabelText(label).parentElement, label).toHaveTextContent('%');
    }
    expect(screen.getByLabelText('Load an example').parentElement).not.toHaveTextContent(/[%$]/);
  });
});
