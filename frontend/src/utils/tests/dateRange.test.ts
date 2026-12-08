import { describe, expect, it } from 'vitest';
import {
  EMPTY_DATE_RANGE,
  formatDateRange,
  getRangeQueryParams,
  isDateRangeEmpty,
  normalizeDateRange,
  serializeLocalDate,
} from '../dateRange';

describe('dateRange utilities', () => {
  it('keeps the initial range empty and serializes local calendar dates', () => {
    expect(EMPTY_DATE_RANGE).toEqual({ from: undefined, to: undefined });
    expect(isDateRangeEmpty(EMPTY_DATE_RANGE)).toBe(true);
    expect(serializeLocalDate(new Date(2026, 0, 4))).toBe('2026-01-04');
  });

  it('returns only selected endpoints in query params', () => {
    expect(getRangeQueryParams({ from: new Date(2026, 0, 4) })).toEqual({
      fromDate: '2026-01-04',
    });
    expect(getRangeQueryParams({ from: undefined, to: new Date(2026, 0, 8) })).toEqual({
      toDate: '2026-01-08',
    });
    expect(getRangeQueryParams(EMPTY_DATE_RANGE)).toEqual({});
  });

  it('normalizes reversed ranges without dropping either endpoint', () => {
    const earlier = new Date(2026, 0, 4);
    const later = new Date(2026, 0, 8);

    expect(normalizeDateRange({ from: later, to: earlier })).toEqual({
      from: earlier,
      to: later,
    });
    expect(getRangeQueryParams({ from: later, to: earlier })).toEqual({
      fromDate: '2026-01-04',
      toDate: '2026-01-08',
    });
  });

  it('labels empty, partial, and complete selections', () => {
    const from = new Date(2026, 0, 4);
    const to = new Date(2026, 0, 8);

    expect(formatDateRange(EMPTY_DATE_RANGE)).toBe('Pick a date range');
    expect(formatDateRange({ from }, 'en-US')).toBe('From Jan 4, 2026');
    expect(formatDateRange({ from: undefined, to }, 'en-US')).toBe('Until Jan 8, 2026');
    expect(formatDateRange({ from, to }, 'en-US')).toBe('Jan 4, 2026 – Jan 8, 2026');
  });
});
