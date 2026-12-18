import type { SectionId } from '../docs/sections.ts';

export const docsHref = (anchor: SectionId): string => `${import.meta.env.BASE_URL}docs.html#${anchor}`;
