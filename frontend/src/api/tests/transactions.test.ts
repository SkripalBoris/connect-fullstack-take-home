import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTransactions } from '../transactions';

const okResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchTransactions', () => {
  it('calls the supplier transactions endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001 });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?page=0&size=10', { signal: undefined });
  });

  it('includes the type filter as a query parameter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, type: 'PAYIN' });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?type=PAYIN&page=0&size=10', {
      signal: undefined,
    });
  });

  it('sends multiple status and customer selections as repeated query parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({
      supplierId: 1001,
      statuses: ['COMPLETED', 'FAILED'],
      customerTypes: ['NEW', 'CURRENT'],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/suppliers/1001/transactions?status=COMPLETED&status=FAILED&customerType=NEW&customerType=CURRENT&page=0&size=10',
      { signal: undefined },
    );
  });

  it('omits empty status and customer selections so the backend returns All', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, statuses: [], customerTypes: [] });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/suppliers/1001/transactions?page=0&size=10',
      { signal: undefined },
    );
  });

  it('combines type and toDate filters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, type: 'PAYOUT', toDate: '2026-12-31' });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?type=PAYOUT&toDate=2026-12-31&page=0&size=10', {
      signal: undefined,
    });
  });

  it('sends both inclusive date endpoints without changing their local date strings', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({
      supplierId: 1001,
      fromDate: '2026-01-04',
      toDate: '2026-01-08',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/suppliers/1001/transactions?fromDate=2026-01-04&toDate=2026-01-08&page=0&size=10',
      { signal: undefined },
    );
  });

  it('sends a partial start date without inventing an end date', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, fromDate: '2026-01-04' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/suppliers/1001/transactions?fromDate=2026-01-04&page=0&size=10',
      { signal: undefined },
    );
  });

  it('passes the abort signal through to fetch', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, toDate: '2026-12-31', signal: controller.signal });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?toDate=2026-12-31&page=0&size=10', {
      signal: controller.signal,
    });
  });

  it('includes the selected page size as a query parameter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, page: 2, size: 20 });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?page=2&size=20', { signal: undefined });
  });

  it('supports fetching all results with size=all', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ transactions: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchTransactions({ supplierId: 1001, size: 'all' });

    expect(fetchMock).toHaveBeenCalledWith('/api/suppliers/1001/transactions?page=0&size=all', { signal: undefined });
  });

  it('returns the parsed response body', async () => {
    const body = { transactions: [{ id: 'tx-1', type: 'ORDER' }] };
    const fetchMock = vi.fn().mockResolvedValue(okResponse(body));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTransactions({ supplierId: 1001 })).resolves.toEqual(body);
  });

  it('throws on a non-OK response', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 } as Response);
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTransactions({ supplierId: 1001 })).rejects.toThrow('Failed to fetch transactions: 500');
  });
});
