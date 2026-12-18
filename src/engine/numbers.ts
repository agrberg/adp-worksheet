export const roundToHundredth = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

/** Removes floating point noise such as 1.3750000000000002. */
export const cleanFloat = (value: number): number => Math.round(value * 1e6) / 1e6;

export const roundToCents = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;
