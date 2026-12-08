import type {
  TransactionListResponse,
  TransactionCustomerType,
  TransactionStatus,
  TransactionType,
} from '../types/transaction';

const BASE_URL = '/api';

type FetchTransactionsParams = {
  supplierId: number;
  type?: TransactionType;
  status?: TransactionStatus;
  statuses?: TransactionStatus[];
  customerTypes?: TransactionCustomerType[];
  fromDate?: string;
  toDate?: string;
  page?: number;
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

  const url = `${BASE_URL}/suppliers/${supplierId}/transactions?${params.toString()}`;
  const response = await fetch(url, { signal } as RequestInit);

  if (!response.ok) {
    throw new Error(`Failed to fetch transactions: ${response.status}`);
  }

  return response.json();
}
