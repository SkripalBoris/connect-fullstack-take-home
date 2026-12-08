import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useTransactions } from './useTransactions';
import { createQueryClient, QueryClientWrapper } from '../test/test-utils';
import type { TransactionFilter, TransactionResultCount } from '../types/transaction';

const okResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;

let queryClient: QueryClient;

function renderTransactionsHook(
  supplierId: number,
  filter: TransactionFilter,
  page = 0,
  resultCount: TransactionResultCount = 10,
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientWrapper client={queryClient}>{children}</QueryClientWrapper>
  );

  return renderHook(() => useTransactions(supplierId, filter, page, resultCount), { wrapper });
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

    const query = queryClient.getQueryCache().find({ queryKey: ['transactions', 1001, 'all', 0, 10] });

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

    const query = queryClient.getQueryCache().find({ queryKey: ['transactions', 1001, 'all', 0, 10] });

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

  it('includes the selected page size in the query key and request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderTransactionsHook(1001, 'all', 1, 20);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient.getQueryCache().find({ queryKey: ['transactions', 1001, 'all', 1, 20] });
    expect(query).toBeDefined();

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/suppliers/1001/transactions?page=1&size=20');
  });
});
