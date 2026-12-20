import { PRESETS } from '../presets/index.ts';
import { analyzeWorkforce } from '../state/toPeople.ts';

/** The worked example of the line-by-line instructions. Its numbers come from the engine, so they cannot go stale. */
export const EXAMPLE_PRESET = PRESETS.find((preset) => preset.id === 'low-participation')!;

const { analysis } = analyzeWorkforce(EXAMPLE_PRESET.inputs);

export const EXAMPLE_LINES = analysis.test!.lines!;
export const EXAMPLE_ANALYSIS = analysis;
