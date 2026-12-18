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
