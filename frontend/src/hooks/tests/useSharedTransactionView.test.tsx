import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryParamProvider } from 'use-query-params';
import { ReactRouter6Adapter } from 'use-query-params/adapters/react-router-6';
import { afterEach, describe, expect, it } from 'vitest';
import { useSharedTransactionView } from '../useSharedTransactionView';

let currentSearch = '';

function SearchCapture() {
  const { search } = useLocation();
  useEffect(() => {
    currentSearch = search;
  }, [search]);
  return null;
}

function createWrapper(initialEntry: string) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryParamProvider
        adapter={ReactRouter6Adapter}
        options={{ removeDefaultsFromUrl: true, updateType: 'pushIn' }}
      >
        <SearchCapture />
        {children}
      </QueryParamProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  currentSearch = '';
});

describe('useSharedTransactionView', () => {
  it('restores page, tab, local dates, and multi-select filters from the URL', () => {
    const wrapper = createWrapper(
      '/?page=2&tab=payouts&fromDate=2026-12-01&toDate=2026-12-07&status=FAILED&status=CANCELLED&customerType=NEW',
    );
    const { result } = renderHook(() => useSharedTransactionView(), { wrapper });

    expect(result.current.page).toBe(2);
    expect(result.current.filter).toBe('payouts');
    expect(result.current.dateRange.from).toEqual(new Date(2026, 11, 1));
    expect(result.current.dateRange.to).toEqual(new Date(2026, 11, 7));
    expect(result.current.filters).toEqual({
      statuses: ['FAILED', 'CANCELLED'],
      customerTypes: ['NEW'],
    });
  });

  it('resets page when tab, date range, or filters change', async () => {
    const wrapper = createWrapper('/?page=4&tab=sales');
    const { result } = renderHook(() => useSharedTransactionView(), { wrapper });

    act(() => result.current.setFilter('payouts'));
    await waitFor(() => expect(result.current.page).toBe(0));
    expect(result.current.filter).toBe('payouts');

    act(() => result.current.setPage(3));
    await waitFor(() => expect(result.current.page).toBe(3));
    act(() => result.current.setFilters({ statuses: ['FAILED'], customerTypes: [] }));
    await waitFor(() => expect(result.current.page).toBe(0));
    expect(currentSearch).toContain('status=FAILED');

    act(() => result.current.setDateRange({ from: new Date(2026, 11, 1), to: new Date(2026, 11, 7) }));
    await waitFor(() => expect(currentSearch).toContain('fromDate=2026-12-01'));
    expect(result.current.page).toBe(0);
  });

  it('normalizes invalid page and dates safely', () => {
    const wrapper = createWrapper('/?page=-2&fromDate=not-a-date&toDate=2026-02-31');
    const { result } = renderHook(() => useSharedTransactionView(), { wrapper });

    expect(result.current.page).toBe(0);
    expect(result.current.dateRange.from).toBeUndefined();
    expect(result.current.dateRange.to).toBeUndefined();
  });
});
