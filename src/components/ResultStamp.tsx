import type { PlanStatus } from '../engine/index.ts';

const STAMP: Record<PlanStatus, { word: string; icon: string }> = {
  pass: { word: 'PASSES', icon: '✓' },
  'deemed-pass': { word: 'PASSES', icon: '✓' },
  fail: { word: 'FAILS', icon: '✗' },
  exempt: { word: 'EXEMPT', icon: '−' },
};

interface ResultStampProps {
  status: PlanStatus;
  /** The margin in words, for example "The HCE average is 0.40 points under the limit." */
  margin?: string;
}

export function ResultStamp({ status, margin }: ResultStampProps) {
  const { word, icon } = STAMP[status];
  return (
    <div role="status" className={`stamp stamp--${status}`}>
      <span aria-hidden="true" className="stamp__icon">
        {icon}
      </span>
      {word}
      {margin && <span className="stamp__margin">{margin}</span>}
    </div>
  );
}
