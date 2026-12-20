import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { PRESETS } from '../presets/index.ts';
import { buildView } from '../state/view.ts';
import { Worksheet } from './Worksheet.tsx';

const shownValue = (line: number): string =>
  document.querySelector(`[data-line="${line}"] .line-row__value`)!.textContent!;
const points = (text: string): number => Number.parseFloat(text);

test('lines 2 to 6 follow from line 1 by the rule of each line, and line 9 is line 6 minus line 7', () => {
  render(<Worksheet view={buildView(PRESETS[1].inputs)} />);
  const line1 = points(shownValue(1));
  expect(line1).toBeGreaterThan(0);
  expect(points(shownValue(2))).toBeCloseTo(1.25 * line1, 2);
  expect(points(shownValue(3))).toBeCloseTo(line1 + 2, 2);
  expect(points(shownValue(4))).toBeCloseTo(2 * line1, 2);
  expect(points(shownValue(5))).toBeCloseTo(Math.min(line1 + 2, 2 * line1), 2);
  expect(points(shownValue(6))).toBeCloseTo(Math.max(1.25 * line1, Math.min(line1 + 2, 2 * line1)), 2);
  expect(points(shownValue(9))).toBeCloseTo(points(shownValue(6)) - points(shownValue(7)), 2);
});

test('line 5 is the smaller of lines 3 and 4 on both sides of an NHCE ADP of 2%', () => {
  const quick = (nhce: number) =>
    buildView({ ...PRESETS[0].inputs, mode: 'quick', quickHceAdp: 5, quickNhceAdp: nhce, safeHarbor: 'none' });
  render(<Worksheet view={quick(1)} />);
  expect(shownValue(5)).toBe('2.00%');
  document.body.innerHTML = '';
  render(<Worksheet view={quick(4)} />);
  expect(shownValue(5)).toBe('6.00%');
});
