import { useCallback } from 'react';
import { useQueryParams } from 'use-query-params';
import type { DateRange } from 'react-day-picker';
import type { TransactionFilter, TransactionFilters } from '../types/transaction';
import { getRangeQueryParams, normalizeDateRange, parseLocalDate } from '../utils/dateRange';
import { sharedViewParamConfig } from '../utils/sharedViewParams';

export function useSharedTransactionView() {
  const [query, setQuery] = useQueryParams(sharedViewParamConfig);
  const page = Number.isInteger(query.page) && query.page >= 0 ? query.page : 0;
  const dateRange: DateRange = normalizeDateRange({
    from: parseLocalDate(query.fromDate),
    to: parseLocalDate(query.toDate),
  });
  const filters: TransactionFilters = {
    statuses: query.status ?? [],
    customerTypes: query.customerType ?? [],
  };

  const setFilter = useCallback((tab: TransactionFilter) => {
    setQuery({ tab, page: 0 }, 'pushIn');
  }, [setQuery]);

  const setPage = useCallback((nextPage: number) => {
    setQuery({ page: Math.max(0, nextPage) }, 'pushIn');
  }, [setQuery]);

  const setDateRange = useCallback((nextRange: DateRange) => {
    const dates = getRangeQueryParams(nextRange);
    setQuery({
      fromDate: dates.fromDate ?? null,
      toDate: dates.toDate ?? null,
      page: 0,
    }, 'pushIn');
  }, [setQuery]);

  const setFilters = useCallback((nextFilters: TransactionFilters) => {
    setQuery({
      status: nextFilters.statuses.length > 0 ? nextFilters.statuses : null,
      customerType: nextFilters.customerTypes.length > 0 ? nextFilters.customerTypes : null,
      page: 0,
    }, 'pushIn');
  }, [setQuery]);

  return {
    filter: query.tab ?? 'all',
    page,
    dateRange,
    filters,
    setFilter,
    setPage,
    setDateRange,
    setFilters,
  };
}
