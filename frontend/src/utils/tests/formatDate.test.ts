import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate } from '../formatDate';

describe('formatDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns Today for today', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-12-06')).toBe('Today');
  });

  it('returns Yesterday for yesterday', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-12-05')).toBe('Yesterday');
  });

  it('formats older dates using en-GB', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-11-15')).toBe('Sun, 15 Nov 2026');
  });

  // Invalid-date handling is fixed in phase 3: null/unparseable dates render as the
  // explicit 'Unknown date' bucket instead of an Invalid Date.
  it('renders a null date as the Unknown date bucket label', () => {
    expect(formatDate(null)).toBe('Unknown date');
  });

  it('renders an unparseable date as the Unknown date bucket label', () => {
    expect(formatDate('not-a-date')).toBe('Unknown date');
  });
});
