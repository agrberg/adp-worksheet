import { describe, expect, test } from 'vitest';
import { PRESETS } from './index.ts';
import { analyzeWorkforce } from '../state/toPeople.ts';
import { normalizePlanInputs } from '../state/normalize.ts';

describe.each(PRESETS)('preset $id', (preset) => {
  test(`has the locked outcome ${preset.expected}`, () => {
    expect(analyzeWorkforce(preset.inputs).analysis.status).toBe(preset.expected);
  });

  test('is already normalized', () => {
    expect(normalizePlanInputs(preset.inputs)).toEqual(preset.inputs);
  });

  test('has a one-sentence lesson', () => {
    expect(preset.lesson.endsWith('.')).toBe(true);
    expect(preset.lesson.split('. ').length).toBe(1);
  });
});

test('the two top-paid presets differ only in the election', () => {
  const on = PRESETS.find((preset) => preset.id === 'top-paid-on')!;
  const off = PRESETS.find((preset) => preset.id === 'top-paid-off')!;
  expect({ ...on.inputs, topPaidGroup: false }).toEqual(off.inputs);
});
