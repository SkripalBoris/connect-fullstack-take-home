import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useTransactions } from '../useTransactions';
import { createQueryClient, QueryClientWrapper } from '../../test/test-utils';
import type {
  TransactionFilters,
  TransactionFilter,
  TransactionListResponse,
  TransactionResultCount,
} from '../../types/transaction';
import type { DateRange } from 'react-day-picker';

const okResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;

const listResponse = (totalElements: number): TransactionListResponse => ({
  transactions: [],
  page: 0,
  size: 10,
  totalElements,
  totalPages: Math.ceil(totalElements / 10),
});

let queryClient: QueryClient;

function renderTransactionsHook(
  supplierId: number,
  filter: TransactionFilter,
  page = 0,
  resultCount: TransactionResultCount = 10,
  dateRange?: DateRange,
  filters?: TransactionFilters,
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientWrapper client={queryClient}>{children}</QueryClientWrapper>
  );

  return renderHook(() => useTransactions(supplierId, filter, page, resultCount, dateRange, filters), { wrapper });
}

beforeEach(() => {
  queryClient = createQueryClient();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useTransactions', () => {
  it('uses the transactions query key for supplier and filter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'all');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient.getQueryCache().find({
      queryKey: ['transactions', 1001, 'all', 0, 10, undefined, undefined],
    });

    expect(query).toBeDefined();
    expect(query?.state.data).toEqual({ transactions: [] });
  });

  it('does not refetch on window focus', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'all');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    window.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const query = queryClient.getQueryCache().find({
      queryKey: ['transactions', 1001, 'all', 0, 10, undefined, undefined],
    });

    expect(query?.options).toMatchObject({ refetchOnWindowFocus: false });
  });

  it('maps the balance_payments filter to the PAYIN type', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'balance_payments');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/suppliers/1001/transactions?type=PAYIN&page=0&size=10');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('maps the payouts filter to the PAYOUT type', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'payouts');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/suppliers/1001/transactions?type=PAYOUT&page=0&size=10');
  });

  it('keys and fetches each status/customer selection independently', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(listResponse(8)));
    vi.stubGlobal('fetch', fetchMock);
    const filters: TransactionFilters = {
      statuses: ['COMPLETED', 'FAILED'],
      customerTypes: ['NEW'],
    };

    const { result } = renderTransactionsHook(1001, 'all', 0, 10, undefined, filters);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryCache().find({
      queryKey: ['transactions', 1001, 'all', 0, 10, undefined, undefined, filters.statuses, filters.customerTypes],
      exact: true,
    })).toBeDefined();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/suppliers/1001/transactions?status=COMPLETED&status=FAILED&customerType=NEW&page=0&size=10',
    );
  });

  it('includes the selected page size in the query key and request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'all', 1, 20);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient.getQueryCache().find({
      queryKey: ['transactions', 1001, 'all', 1, 20, undefined, undefined],
    });
    expect(query).toBeDefined();

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/suppliers/1001/transactions?page=1&size=20');
  });

  it('keys and fetches each date range independently, including partial endpoints', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(listResponse(12)));
    vi.stubGlobal('fetch', fetchMock);
    const dateRange = { from: new Date(2026, 0, 4), to: new Date(2026, 0, 8) };

    const { result } = renderTransactionsHook(1001, 'all', 0, 10, dateRange);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryCache().find({
      queryKey: ['transactions', 1001, 'all', 0, 10, '2026-01-04', '2026-01-08'],
      exact: true,
    })).toBeDefined();
    expect(queryClient.getQueryData([
      'transactions-total', 1001, 'all', '2026-01-04', '2026-01-08',
    ])).toBe(12);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/suppliers/1001/transactions?fromDate=2026-01-04&toDate=2026-01-08&page=0&size=10',
    );
  });

  it('removes every cached page except the current one and stores the new total when totalElements changes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(listResponse(32)));
    vi.stubGlobal('fetch', fetchMock);

    const totalElementsQueryKey = ['transactions-total', 1001, 'all', undefined, undefined];
    const queryKey = ['transactions', 1001, 'all', 0, 10, undefined, undefined];
    const otherPageQueryKey = ['transactions', 1001, 'all', 1, 10, undefined, undefined];
    const otherFilterQueryKey = ['transactions', 1001, 'sales', 0, 10, undefined, undefined];
    queryClient.setQueryData(totalElementsQueryKey, 25);
    // Seeded data is stale so the hook still fetches the new page.
    queryClient.setQueryData(queryKey, listResponse(25), { updatedAt: 0 });
    queryClient.setQueryData(otherPageQueryKey, listResponse(25));
    queryClient.setQueryData(otherFilterQueryKey, listResponse(25));
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');

    renderTransactionsHook(1001, 'all');

    await waitFor(() =>
      expect(removeQueriesSpy).toHaveBeenCalledWith({
        queryKey: ['transactions', 1001],
        predicate: expect.any(Function),
      }),
    );

    expect(queryClient.getQueryCache().find({ queryKey, exact: true })).toBeDefined();
    expect(queryClient.getQueryCache().find({ queryKey: otherPageQueryKey, exact: true })).toBeUndefined();
    expect(queryClient.getQueryCache().find({ queryKey: otherFilterQueryKey, exact: true })).toBeUndefined();
    expect(queryClient.getQueryData(totalElementsQueryKey)).toBe(32);
  });

  it('keeps the cached pages and total when totalElements is unchanged', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(listResponse(25)));
    vi.stubGlobal('fetch', fetchMock);

    const totalElementsQueryKey = ['transactions-total', 1001, 'all', undefined, undefined];
    const queryKey = ['transactions', 1001, 'all', 0, 10, undefined, undefined];
    const otherPageQueryKey = ['transactions', 1001, 'all', 1, 10, undefined, undefined];
    queryClient.setQueryData(totalElementsQueryKey, 25);
    queryClient.setQueryData(queryKey, listResponse(25), { updatedAt: 0 });
    queryClient.setQueryData(otherPageQueryKey, listResponse(25));
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');

    const { result } = renderTransactionsHook(1001, 'all');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(removeQueriesSpy).not.toHaveBeenCalled();
    expect(queryClient.getQueryCache().find({ queryKey: otherPageQueryKey, exact: true })).toBeDefined();
    expect(queryClient.getQueryData(totalElementsQueryKey)).toBe(25);
  });

  it('keeps pages fresh for five minutes and cached for thirty', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(listResponse(25)));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'all');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient
      .getQueryCache()
      .find({ queryKey: ['transactions', 1001, 'all', 0, 10, undefined, undefined], exact: true });

    expect(query?.observers[0]?.options.staleTime).toBe(5 * 60 * 1000);
    expect(query?.options.gcTime).toBe(30 * 60 * 1000);
  });
});
