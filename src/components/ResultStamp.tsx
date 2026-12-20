import { ResultStamp as LedgerResultStamp } from 'ledger-theme';
import type { PlanStatus } from '../engine/index.ts';

const STAMP: Record<PlanStatus, { tone: 'pass' | 'fail' | 'note'; word: string; icon: string }> = {
  pass: { tone: 'pass', word: 'PASSES', icon: '✓' },
  'deemed-pass': { tone: 'pass', word: 'PASSES', icon: '✓' },
  fail: { tone: 'fail', word: 'FAILS', icon: '✗' },
  exempt: { tone: 'note', word: 'EXEMPT', icon: '−' },
};

interface ResultStampProps {
  status: PlanStatus;
  /** The margin in words, for example "The HCE average is 0.40 points under the limit." */
  margin?: string;
}

export function ResultStamp({ status, margin }: ResultStampProps) {
  return <LedgerResultStamp {...STAMP[status]} margin={margin} />;
}
