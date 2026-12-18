import { describe, expect, test } from 'vitest';
import { PRESETS } from '../presets/index.ts';
import { defaultPlanInputs } from './normalize.ts';
import { buildView, marginSentence } from './view.ts';

describe('buildView in quick mode', () => {
  const quick = (hce: number, nhce: number, safeHarbor: 'none' | 'basic' = 'none') =>
    buildView({ ...defaultPlanInputs(), mode: 'quick', quickHceAdp: hce, quickNhceAdp: nhce, safeHarbor });

  test('passes when the HCE average is at or under the limit', () => {
    const view = quick(5, 4);
    expect(view.status).toBe('pass');
    expect(view.test?.lines?.line6).toBe(6);
    expect(view.headroom?.hceAdpPoints).toBe(1);
    expect(view.workforce).toBeNull();
  });

  test('fails over the limit and names the QNEC rate that fixes it', () => {
    const view = quick(7, 2);
    expect(view.status).toBe('fail');
    expect(view.qnecPercent).toBeGreaterThan(0);
    expect(view.headroom).toBeNull();
  });

  test('a passing plan has no QNEC and a safe harbor plan has no test', () => {
    expect(quick(3, 3).qnecPercent).toBe(0);
    const exempt = quick(9, 1, 'basic');
    expect(exempt.status).toBe('exempt');
    expect(exempt.test).toBeNull();
    expect(exempt.qnecPercent).toBe(0);
  });
});

describe('buildView in workforce mode', () => {
  test.each(PRESETS)('matches the locked outcome of preset $id', (preset) => {
    expect(buildView(preset.inputs).status).toBe(preset.expected);
  });
});

describe('the lowest NHCE ADP that would pass', () => {
  test.each([
    [3, 1.5],
    [5, 3],
    [10, 8],
    [12.5, 10],
  ])('in quick mode, for an HCE ADP of %f it is %f', (hce, lowest) => {
    const view = buildView({ ...defaultPlanInputs(), mode: 'quick', quickHceAdp: hce, quickNhceAdp: lowest });
    expect(view.status).toBe('pass');
    expect(view.headroom?.lowestPassingNhceAdp).toBe(lowest);
  });

  test('in workforce mode it is the same value as the one for the HCE ADP of the plan', () => {
    const view = buildView(PRESETS[0].inputs);
    expect(view.status).toBe('pass');
    const hce = view.test!.hceAdp;
    expect(hce).toBeGreaterThanOrEqual(4);
    expect(view.headroom?.lowestPassingNhceAdp).toBe(Math.round((hce - 2) * 100) / 100);
    expect(view.workforce?.analysis.headroom?.lowestPassingNhceAdp).toBe(view.headroom?.lowestPassingNhceAdp);
  });
});

describe('marginSentence', () => {
  test('says under, over, and exactly at the limit', () => {
    const base = { ...defaultPlanInputs(), mode: 'quick' as const };
    expect(marginSentence(buildView({ ...base, quickHceAdp: 5, quickNhceAdp: 4 }))).toBe(
      'The HCE ADP is 1.00 points under the limit.',
    );
    expect(marginSentence(buildView({ ...base, quickHceAdp: 7, quickNhceAdp: 4 }))).toBe(
      'The HCE ADP is 1.00 points over the limit.',
    );
    expect(marginSentence(buildView({ ...base, quickHceAdp: 6, quickNhceAdp: 4 }))).toBe(
      'The HCE ADP is exactly at the limit.',
    );
  });

  test('says a safe harbor plan skips the test and an all-HCE plan is deemed to pass', () => {
    expect(marginSentence(buildView(PRESETS[6].inputs))).toMatch(/safe harbor/i);
    expect(marginSentence(buildView(PRESETS[7].inputs))).toMatch(/deemed to pass/i);
  });
});
