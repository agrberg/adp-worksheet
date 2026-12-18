import type { ReactNode } from 'react';
import type { SectionId } from '../sections.ts';
import { BASICS } from './basics.tsx';
import { DESIGN } from './design.tsx';
import { LIMITS } from './limits.tsx';
import { MODEL } from './model.tsx';
import { REFERENCE } from './reference.tsx';
import { REFUNDS } from './refunds.tsx';

export const CONTENT: Record<SectionId, ReactNode> = {
  ...BASICS,
  ...LIMITS,
  ...MODEL,
  ...REFUNDS,
  ...DESIGN,
  ...REFERENCE,
} as Record<SectionId, ReactNode>;
