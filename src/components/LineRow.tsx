import type { ReactNode } from 'react';
import { docsHref } from '../help/links.ts';
import type { SectionId } from '../docs/sections.ts';

interface LineRowProps {
  line: number;
  label: ReactNode;
  value: ReactNode;
}

export function LineRow({ line, label, value }: LineRowProps) {
  const anchor = `line-${line}` as SectionId;
  return (
    <div className="line-row" data-line={line}>
      <span className="line-row__number">{line}</span>
      <a href={docsHref(anchor)}>{label}</a>
      <span className="line-row__value">{value}</span>
    </div>
  );
}
