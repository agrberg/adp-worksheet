import { describe, expect, test } from 'vitest';
import { SECTIONS } from '../docs/sections.ts';
import { FIELDS, fieldById } from './fields.ts';
import { docsHref } from './links.ts';

const sectionIds = SECTIONS.map((section) => section.id) as string[];

describe('the field registry', () => {
  test('every field has a unique id', () => {
    const ids = FIELDS.map((field) => field.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every hint is one sentence of 140 characters or fewer', () => {
    for (const field of FIELDS) {
      expect(field.hint.length, field.id).toBeGreaterThan(0);
      expect(field.hint.length, field.id).toBeLessThanOrEqual(140);
    }
  });

  test('every anchor is a section of the docs page', () => {
    for (const field of FIELDS) expect(sectionIds, field.id).toContain(field.anchor);
  });

  test('the link of a field is the site base, the docs page, and the section id', () => {
    expect(docsHref(fieldById('owner').anchor)).toBe(`${import.meta.env.BASE_URL}docs.html#owners`);
  });
});

describe('the section registry', () => {
  test('every id is unique kebab case', () => {
    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    for (const id of sectionIds) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test('a section exists for each worksheet line', () => {
    for (let line = 1; line <= 9; line++) expect(sectionIds).toContain(`line-${line}`);
  });
});
