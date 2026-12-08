import { describe, expect, it } from 'vitest';
import { formatCommissionPercent } from '../formatCommissionPercent';

describe('formatCommissionPercent', () => {
  it('returns 0% when the gross amount is zero', () => {
    expect(formatCommissionPercent(12.5, 0)).toBe('0%');
  });

  it('formats an integer percent without decimals', () => {
    expect(formatCommissionPercent(25, 100)).toBe('25%');
  });

  it('formats a fractional percent with one decimal', () => {
    expect(formatCommissionPercent(2.5, 100)).toBe('2.5%');
  });

  it('rounds fractional percents to one decimal via toFixed', () => {
    expect(formatCommissionPercent(2.85, 100)).toBe('2.9%');
  });

  it('computes the percent from fee over gross', () => {
    expect(formatCommissionPercent(3, 10)).toBe('30%');
  });

  it('keeps negative percent values', () => {
    expect(formatCommissionPercent(-10, 100)).toBe('-10%');
  });
});
