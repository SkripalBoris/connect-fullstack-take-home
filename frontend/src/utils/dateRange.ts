import type { DateRange } from 'react-day-picker';

export const EMPTY_DATE_RANGE: DateRange = { from: undefined, to: undefined };

export function parseLocalDate(value: string | null | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return date;
}

export function serializeLocalDate(date: Date | undefined): string | undefined {
  if (!date) return undefined;

  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeDateRange(range: DateRange | undefined): DateRange {
  if (!range) return EMPTY_DATE_RANGE;
  if (range.from && range.to && range.from > range.to) {
    return { from: range.to, to: range.from };
  }
  return { from: range.from, to: range.to };
}

export function isDateRangeEmpty(range: DateRange): boolean {
  return !range.from && !range.to;
}

export function getRangeQueryParams(
  range: DateRange,
): { fromDate?: string; toDate?: string } {
  const normalized = normalizeDateRange(range);
  return {
    ...(normalized.from ? { fromDate: serializeLocalDate(normalized.from) } : {}),
    ...(normalized.to ? { toDate: serializeLocalDate(normalized.to) } : {}),
  };
}

export function formatDateRange(range: DateRange, locale?: string): string {
  const format = (date: Date): string =>
    new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);

  if (!range.from && !range.to) return 'Pick a date range';
  if (range.from && !range.to) return `From ${format(range.from)}`;
  if (!range.from && range.to) return `Until ${format(range.to)}`;
  return `${format(range.from!)} – ${format(range.to!)}`;
}
