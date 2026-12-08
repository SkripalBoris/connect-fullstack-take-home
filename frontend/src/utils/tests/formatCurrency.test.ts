import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../formatCurrency';

describe('formatCurrency', () => {
  it('formats amounts as EUR using en-IE locale', () => {
    expect(formatCurrency(42)).toBe('€42.00');
  });

  it('formats decimal amounts with two decimals', () => {
    expect(formatCurrency(35.7)).toBe('€35.70');
  });

  it('formats thousands with grouping', () => {
    expect(formatCurrency(1234.5)).toBe('€1,234.50');
  });

  it('formats negative amounts', () => {
    expect(formatCurrency(-30)).toBe('-€30.00');
  });
});
