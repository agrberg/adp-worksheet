import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { CalculatorApp } from './CalculatorApp.tsx';
import { DocsApp } from './docs/DocsApp.tsx';

test('the calculator page has a title', () => {
  render(<CalculatorApp />);
  expect(screen.getByRole('heading', { level: 1, name: 'ADP Worksheet' })).toBeInTheDocument();
});

test('the docs page has a title', () => {
  render(<DocsApp />);
  expect(screen.getByRole('heading', { level: 1, name: /instructions/i })).toBeInTheDocument();
});
