import type {
  TransactionListResponse,
  TransactionResultCount,
  TransactionCustomerType,
  TransactionStatus,
  TransactionType,
} from '../types/transaction';

const BASE_URL = '/api';

/** Default page size for the paginated transaction endpoint. */
export const TRANSACTIONS_PAGE_SIZE = 10;

type FetchTransactionsParams = {
  supplierId: number;
  type?: TransactionType;
  status?: TransactionStatus;
  statuses?: TransactionStatus[];
  customerTypes?: TransactionCustomerType[];
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: TransactionResultCount;
  signal?: AbortSignal;
};

export async function fetchTransactions({
  supplierId,
  type,
  status,
  statuses,
  customerTypes,
  fromDate,
  toDate,
  page = 0,
  size = 10,
  signal,
}: FetchTransactionsParams): Promise<TransactionListResponse> {
  const params = new URLSearchParams();

  if (type) params.set('type', type);
  if (status) params.set('status', status);
  statuses?.forEach((selectedStatus) => params.append('status', selectedStatus));
  customerTypes?.forEach((customerType) => params.append('customerType', customerType));
  if (fromDate) params.set('fromDate', fromDate);
  if (toDate) params.set('toDate', toDate);
  params.set('page', String(page));
  params.set('size', String(size));

  const url = `${BASE_URL}/suppliers/${supplierId}/transactions?${params.toString()}`;
  const response = await fetch(url, { signal } as RequestInit);

  if (!response.ok) {
    throw new Error(`Failed to fetch transactions: ${response.status}`);
  }

  return response.json();
}
