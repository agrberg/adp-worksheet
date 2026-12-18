import type { ReactNode } from 'react';
import { SOURCES, type SourceId } from './sources.ts';

interface CitedProps {
  source: SourceId;
  /** The paragraph inside the source, for example "(a)(1)(i)". */
  at?: string;
  children: ReactNode;
}

function Citation({ source, at }: { source: SourceId; at?: string }) {
  const { short, title, url } = SOURCES[source];
  return (
    <a className="citation" href={url} title={title}>
      {short}
      {at ? ` ${at}` : ''}
    </a>
  );
}

/** A statement of a rule. The type requires a source, so a rule cannot go in without one. */
export function Claim({ source, at, children }: CitedProps) {
  return (
    <p className="claim">
      {children} <Citation source={source} at={at} />
    </p>
  );
}

/** Exact words from a source. */
export function Quote({ source, at, children }: CitedProps) {
  return (
    <blockquote className="quote">
      <p>“{children}”</p>
      <footer>
        <Citation source={source} at={at} />
      </footer>
    </blockquote>
  );
}

/** A comment in the margin, in the voice of the form. */
export function Note({ children }: { children: ReactNode }) {
  return <aside className="margin-note">{children}</aside>;
}

/** Marks a view that the author holds. It is not a rule. */
export function Opinion({ children }: { children: ReactNode }) {
  return (
    <aside className="margin-note margin-note--opinion">
      <strong>Opinion.</strong> {children}
    </aside>
  );
}

export function Term({ children }: { children: ReactNode }) {
  return <dfn>{children}</dfn>;
}
