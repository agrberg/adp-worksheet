import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { safeHarborCosts } from '../engine/index.ts';
import { formatDollars, formatPercent } from '../format.ts';
import { PRESETS } from '../presets/index.ts';
import { refundByCohort } from '../state/toPeople.ts';
import { buildView } from '../state/view.ts';
import { PartIV } from './PartIV.tsx';

const failing = PRESETS[1].inputs;
const view = buildView(failing);

test('the refund table shows the refund of each group and the total from the engine', () => {
  render(<PartIV view={view} inputs={failing} />);
  const { workforce } = view;
  const total = workforce!.analysis.refund!.totalRefund;
  expect(total).toBeGreaterThan(0);
  const table = screen.getAllByRole('table')[0];
  expect(within(table).getByText(formatDollars(total), { selector: 'tfoot td' })).toBeInTheDocument();
  const byCohort = refundByCohort(workforce!, failing.cohorts.length);
  const first = byCohort.findIndex((refund) => refund.total > 0);
  const row = within(table).getByRole('row', { name: new RegExp(failing.cohorts[first].label) });
  expect(within(row).getByText(formatDollars(byCohort[first].refundEach))).toBeInTheDocument();
  expect(within(row).getByText(formatDollars(byCohort[first].total))).toBeInTheDocument();
});

test('the QNEC sentence shows the percent and the cost of a failing plan, and a passing plan has none', () => {
  const { unmount } = render(<PartIV view={view} inputs={failing} />);
  expect(view.qnecPercent).toBeGreaterThan(0);
  const sentence = screen.getByText(/give every eligible NHCE/i).closest('p')!;
  expect(sentence).toHaveTextContent(formatPercent(view.qnecPercent));
  expect(sentence).toHaveTextContent(formatDollars(view.workforce!.analysis.qnec!.cost));
  unmount();
  const passing = PRESETS[0].inputs;
  render(<PartIV view={buildView(passing)} inputs={passing} />);
  expect(screen.queryByText(/give every eligible NHCE/i)).not.toBeInTheDocument();
});

test('the box that also gives HCEs the formula raises the cost of each design', async () => {
  render(<PartIV view={view} inputs={failing} />);
  const people = view.workforce!.analysis.evaluation.people;
  const without = safeHarborCosts(people, { includeHces: false }).basic.cost;
  const withHces = safeHarborCosts(people, { includeHces: true }).basic.cost;
  expect(withHces).toBeGreaterThan(without);
  const row = () => screen.getByRole('row', { name: /basic/i });
  expect(row()).toHaveTextContent(formatDollars(without));
  await userEvent.click(screen.getByLabelText(/also give hces/i));
  expect(row()).toHaveTextContent(formatDollars(withHces));
});
