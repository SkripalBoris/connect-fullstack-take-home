import { hashKey, keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTransactions } from '../api/transactions';
import type { DateRange } from 'react-day-picker';
import type {
  TransactionFilter,
  TransactionListResponse,
  TransactionResultCount,
  TransactionType,
} from '../types/transaction';
import { getRangeQueryParams } from '../utils/dateRange';

const filterToType: Record<TransactionFilter, TransactionType | undefined> = {
  all: undefined,
  sales: 'ORDER',
  balance_payments: 'PAYIN',
  payouts: 'PAYOUT',
  other: 'OTHER',
};

const STALE_TIME_MS = 5 * 60 * 1000;
const GC_TIME_MS = 30 * 60 * 1000;

export function useTransactions(
  supplierId: number,
  filter: TransactionFilter,
  page: number,
  resultCount: TransactionResultCount = 10,
  dateRange: DateRange = { from: undefined, to: undefined },
) {
  const type = filterToType[filter];
  const { fromDate, toDate } = getRangeQueryParams(dateRange);
  const queryClient = useQueryClient();
  const rootQueryKey = ['transactions', supplierId];
  const queryKey = [...rootQueryKey, filter, page, resultCount, fromDate, toDate];
  // The total is independent of page and result count, so it is shared by
  // every page of a supplier/filter/date-range combination.
  const totalElementsQueryKey = ['transactions-total', supplierId, filter, fromDate, toDate];

  return useQuery<TransactionListResponse>({
    queryKey,
    queryFn: async ({ signal }) => {
      const response = await fetchTransactions({
        supplierId,
        type,
        fromDate,
        toDate,
        page,
        size: resultCount,
        signal,
      });
      const previousTotalElements = queryClient.getQueryData<number>(totalElementsQueryKey);
      if (
        previousTotalElements !== undefined &&
        previousTotalElements !== response.totalElements
      ) {
        const currentQueryHash = hashKey(queryKey);
        queryClient.removeQueries({
          queryKey: rootQueryKey,
          predicate: (cachedQuery) => cachedQuery.queryHash !== currentQueryHash,
        });
      }
      queryClient.setQueryData(totalElementsQueryKey, response.totalElements);
      return response;
    },
    staleTime: STALE_TIME_MS,
    gcTime: GC_TIME_MS,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });
}
