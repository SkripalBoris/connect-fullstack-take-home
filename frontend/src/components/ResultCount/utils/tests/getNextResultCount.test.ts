import { describe, expect, it } from 'vitest';
import { getNextResultCount } from '../getNextResultCount';

describe('getNextResultCount', () => {
  it('maps supported raw select values to result counts', () => {
    expect(getNextResultCount('10')).toBe(10);
    expect(getNextResultCount('20')).toBe(20);
    expect(getNextResultCount('all')).toBe('all');
  });

  it('falls back to 10 for unknown values', () => {
    expect(getNextResultCount('')).toBe(10);
    expect(getNextResultCount('30')).toBe(10);
    expect(getNextResultCount('ALL')).toBe(10);
    expect(getNextResultCount('everything')).toBe(10);
  });
});
