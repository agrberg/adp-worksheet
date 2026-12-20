import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FIELDS } from '../help/fields.ts';
import { DocsApp } from './DocsApp.tsx';
import { SECTIONS } from './sections.ts';

test('the docs page renders an element for every section id', () => {
  const { container } = render(<DocsApp />);
  for (const section of SECTIONS) {
    const element = container.querySelector(`[id="${section.id}"]`);
    expect(element, section.id).not.toBeNull();
    expect(element!.querySelector('h2')).toHaveTextContent(section.title);
  }
});

test('every field anchor lands on a rendered section', () => {
  const { container } = render(<DocsApp />);
  for (const field of FIELDS) expect(container.querySelector(`[id="${field.anchor}"]`), field.id).not.toBeNull();
});

test('no id appears twice on the page', () => {
  const { container } = render(<DocsApp />);
  const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
});

const SECTIONS_WITHOUT_RULES = new Set([
  'line-9',
  'cohorts',
  'worked-examples',
  'model-limits',
  'personal-section',
  'match-vs-nonelective',
  'critiques-and-defenses',
  'glossary',
  'disclaimer',
]);

test('every section has content', () => {
  const { container } = render(<DocsApp />);
  for (const section of SECTIONS) {
    const element = container.querySelector(`section[id="${section.id}"]`)!;
    expect(element.children.length, section.id).toBeGreaterThan(1);
  }
});

test('every section that states a rule links to a source', () => {
  const { container } = render(<DocsApp />);
  for (const section of SECTIONS) {
    if (SECTIONS_WITHOUT_RULES.has(section.id)) continue;
    const element = container.querySelector(`section[id="${section.id}"]`)!;
    const citations = element.querySelectorAll('a.citation, ul.source-list a, a[href^="#line-"]');
    expect(citations.length, section.id).toBeGreaterThan(0);
  }
});

test('every citation link points to a public https address', () => {
  const { container } = render(<DocsApp />);
  for (const link of container.querySelectorAll<HTMLAnchorElement>('a.citation')) {
    expect(link.getAttribute('href'), link.textContent ?? '').toMatch(/^https:\/\//);
  }
});

test('the regulation example refund matches the published figures and leaves the ratio above the limit', () => {
  const { container } = render(<DocsApp />);
  const text = container.querySelector('section[id="refunds"]')!.textContent!;
  expect(text).toContain('$3,800');
  expect(text).toContain('$760');
  expect(text).toContain('$4,560');
  expect(text).toContain('4.10%');
  expect(text).toContain('6.41%');
  expect(text).toContain('5.26%');
  expect(text).toContain('which is above the limit of 5%');
});

test('the sections name the cases that the calculator does not model', () => {
  const { container } = render(<DocsApp />);
  const text = (id: string) => container.querySelector(`section[id="${id}"]`)!.textContent!;
  expect(text('model-limits')).toContain('$11,250');
  expect(text('model-limits')).toContain('$11,750');
  expect(text('model-limits')).toContain('Long-term part-time');
  expect(text('top-paid-group')).toContain('no pay last year');
  expect(text('top-paid-group')).toContain('A cutoff inside a cohort');
});

test('a link with a bad percent escape does not stop the page from rendering', () => {
  window.location.hash = '#%';
  expect(() => render(<DocsApp />)).not.toThrow();
  window.location.hash = '';
});
