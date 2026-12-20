import { cleanFloat } from './numbers.ts';

/** The highest HCE ADP that passes, for an NHCE ADP of `nhceAdp`. Both in percent. */
export function hceLimit(nhceAdp: number): number {
  return cleanFloat(Math.max(1.25 * nhceAdp, Math.min(nhceAdp + 2, 2 * nhceAdp)));
}

/** The lowest NHCE ADP that passes, for an HCE ADP of `hceAdp`. Both in percent. */
export function lowestPassingNhceAdp(hceAdp: number): number {
  if (hceAdp < 4) return cleanFloat(hceAdp / 2);
  if (hceAdp <= 10) return cleanFloat(hceAdp - 2);
  return cleanFloat(hceAdp / 1.25);
}
