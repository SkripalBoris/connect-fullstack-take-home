import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchTransactions } from '../api/transactions';
import type {
  TransactionFilter,
  TransactionListResponse,
  TransactionResultCount,
  TransactionType,
} from '../types/transaction';

const filterToType: Record<TransactionFilter, TransactionType | undefined> = {
  all: undefined,
  sales: 'ORDER',
  balance_payments: 'PAYIN',
  payouts: 'PAYOUT',
  other: 'OTHER',
};

export function useTransactions(
  supplierId: number,
  filter: TransactionFilter,
  page: number,
  resultCount: TransactionResultCount = 10,
) {
  const type = filterToType[filter];

  return useQuery<TransactionListResponse>({
    queryKey: ['transactions', supplierId, filter, page, resultCount],
    queryFn: ({ signal }) => fetchTransactions({ supplierId, type, page, size: resultCount, signal }),
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });
}
