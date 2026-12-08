import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BalanceOverview } from '../BalanceOverview';
import { useTransactions } from '../../../hooks/useTransactions';
import type { TransactionListResponse } from '../../../types/transaction';
import { makeTransaction } from '../../../test/mock-factories/transaction-mock-factory';

vi.mock('../../../hooks/useTransactions', () => ({
  useTransactions: vi.fn(),
}));

const mockedUseTransactions = vi.mocked(useTransactions);

function getButtonByName(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

function okResponse(overrides: Partial<TransactionListResponse> = {}): TransactionListResponse {
  return {
    transactions: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
    ...overrides,
  };
}

type UseTransactionsState = {
  data?: TransactionListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  isPlaceholderData?: boolean;
  isError?: boolean;
  refetch?: () => void;
};

let useTransactionsState: UseTransactionsState = {};

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    value: vi.fn(),
  });
  useTransactionsState = {};
  mockedUseTransactions.mockImplementation(
    () =>
      ({
        data: useTransactionsState.data,
        isLoading: useTransactionsState.isLoading ?? false,
        isFetching: useTransactionsState.isFetching ?? false,
        isPlaceholderData: useTransactionsState.isPlaceholderData ?? false,
        isError: useTransactionsState.isError ?? false,
        refetch: useTransactionsState.refetch ?? vi.fn(),
      }) as unknown as ReturnType<typeof useTransactions>,
  );
});

describe('BalanceOverview', () => {
  it('renders a Number of results selector with the supported options', () => {
    useTransactionsState = { data: okResponse() };

    render(<BalanceOverview supplierId={1001} />);

    const select = screen.getByLabelText('Number of results') as HTMLSelectElement;
    expect(select.value).toBe('10');
    expect(screen.getByRole('option', { name: '10' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '20' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'all' })).toBeTruthy();
  });

  it('changes result count, resets to the first page, and requests the selected size', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(getButtonByName('Next page'));
    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 1, 10, expect.any(Object), expect.any(Object));

    await user.selectOptions(screen.getByLabelText('Number of results'), '20');

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 0, 20, expect.any(Object), expect.any(Object));

    await user.selectOptions(screen.getByLabelText('Number of results'), 'all');

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 0, 'all', expect.any(Object), expect.any(Object));
  });
  it('renders no pagination controls when all transactions fit on a single page', () => {
    useTransactionsState = { data: okResponse({ totalElements: 5, totalPages: 1 }) };

    render(<BalanceOverview supplierId={1001} />);

    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('renders next and previous page controls for multi-page results', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    expect(getButtonByName('Previous page')).toBeTruthy();
    expect(getButtonByName('Next page')).toBeTruthy();
    expect(getButtonByName('Go to page 1')).toBeTruthy();
    expect(getButtonByName('Go to page 2')).toBeTruthy();
    expect(getButtonByName('Go to page 3')).toBeTruthy();
    expect(mockedUseTransactions).toHaveBeenCalledWith(1001, 'all', 0, 10, expect.any(Object), expect.any(Object));
  });

  it('windows large page counts while keeping the first and last page reachable', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1' })],
        totalElements: 1000,
        totalPages: 100,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    expect(getButtonByName('Go to page 1')).toBeTruthy();
    expect(getButtonByName('Go to page 5')).toBeTruthy();
    expect(getButtonByName('Go to page 100')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Go to page 6' })).toBeNull();
    expect(screen.getByText('…')).toBeTruthy();
  });

  it('disables previous on the first page, marks the current page aria-disabled, and keeps next enabled', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    expect(getButtonByName('Previous page').disabled).toBe(true);
    expect(getButtonByName('Next page').disabled).toBe(false);

    const currentPage = getButtonByName('Go to page 1');
    expect(currentPage.disabled).toBe(false);
    expect(currentPage.getAttribute('aria-disabled')).toBe('true');
    expect(currentPage.getAttribute('aria-current')).toBe('page');

    expect(getButtonByName('Go to page 2').getAttribute('aria-disabled')).toBe('false');
    expect(getButtonByName('Go to page 3').getAttribute('aria-disabled')).toBe('false');
  });

  it('navigates with Next and Previous and moves aria-current accordingly', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(getButtonByName('Next page'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 1, 10, expect.any(Object), expect.any(Object));
    expect(getButtonByName('Go to page 2').getAttribute('aria-current')).toBe('page');
    expect(getButtonByName('Go to page 2').getAttribute('aria-disabled')).toBe('true');
    expect(getButtonByName('Go to page 2').disabled).toBe(false);
    expect(getButtonByName('Previous page').disabled).toBe(false);

    await user.click(getButtonByName('Previous page'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 0, 10, expect.any(Object), expect.any(Object));
    expect(getButtonByName('Go to page 1').getAttribute('aria-current')).toBe('page');
    expect(getButtonByName('Go to page 1').getAttribute('aria-disabled')).toBe('true');
    expect(getButtonByName('Go to page 1').disabled).toBe(false);
  });

  it('disables next on the last page', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    const nextButton = getButtonByName('Next page');
    await user.click(nextButton);
    await user.click(getButtonByName('Next page'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 2, 10, expect.any(Object), expect.any(Object));
    expect(getButtonByName('Next page').disabled).toBe(true);
    expect(getButtonByName('Previous page').disabled).toBe(false);
  });

  it('announces the current page window and totals via the aria-live region', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: [
          makeTransaction({ id: 'tx-1', closingBalance: 150 }),
          makeTransaction({ id: 'tx-2', closingBalance: 90 }),
        ],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    const liveRegion = screen.getByRole('status');
    expect(liveRegion.getAttribute('aria-live')).toBe('polite');
    expect(liveRegion.textContent).toBe('Page 1 of 3. Showing 1 to 2 of 25 transactions.');
  });

  it('announces the resolved page window for a full first page', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: Array.from({ length: 10 }, (_, index) => makeTransaction({ id: `tx-${index + 1}` })),
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    expect(screen.getByRole('status').textContent).toBe('Page 1 of 3. Showing 1 to 10 of 25 transactions.');
  });

  it('resets to the first page when the filter changes', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', closingBalance: 150 })],
        totalElements: 25,
        totalPages: 3,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(getButtonByName('Next page'));
    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 1, 10, expect.any(Object), expect.any(Object));

    await user.click(screen.getByText('Payouts'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'payouts', 0, 10, expect.any(Object), expect.any(Object));
  });

  it('applies drawer selections and resets pagination to the first page', async () => {
    const user = userEvent.setup();
    useTransactionsState = {
      data: okResponse({ totalElements: 25, totalPages: 3 }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(getButtonByName('Next page'));
    await user.click(getButtonByName('Filters'));
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Completed' }));
    await user.click(getButtonByName('Apply filters'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(
      1001,
      'all',
      0,
      10,
      expect.any(Object),
      {
        statuses: ['COMPLETED'],
        customerTypes: [],
      },
    );
  });

  it('opens the transaction details for the selected transaction by id', async () => {
    const user = userEvent.setup();

    const transaction = makeTransaction({ id: 'tx-42', reference: 'REF-42', description: 'Specific transaction' });

    useTransactionsState = {
      data: okResponse({ transactions: [transaction], totalElements: 1, totalPages: 1 }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(screen.getByText('REF-42'));

    expect(screen.getByText('Transaction Details')).toBeTruthy();
  });

  it('closes the details dialog on Escape', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-1', reference: 'REF-1' })],
        totalElements: 1,
        totalPages: 1,
      }),
    };

    render(<BalanceOverview supplierId={1001} />);

    await user.click(screen.getByText('REF-1'));
    expect(screen.getByRole('dialog')).toBeTruthy();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('marks the results region busy while a request is in flight', () => {
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction()],
        totalElements: 1,
        totalPages: 1,
      }),
      isFetching: true,
    };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(region.getAttribute('aria-busy')).toBe('true');
  });

  it('replaces the previous page with 3 skeleton cards after 500ms while fetching a paginated result', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse({
        page: 1,
        transactions: [makeTransaction({ id: 'tx-prior', reference: 'REF-PRIOR' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: true,
    };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-PRIOR')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.getAllByTestId('transaction-skeleton')).toHaveLength(3);
    expect(screen.queryByText('REF-PRIOR')).toBeNull();
    expect(screen.queryByText('No transactions found.')).toBeNull();
    expect(screen.queryByText('Failed to load transactions.')).toBeNull();
  });

  it('keeps previous data without skeletons when the fetch resolves before the delay', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-prior', reference: 'REF-PRIOR' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: true,
    };

    const { rerender } = render(<BalanceOverview supplierId={1001} />);

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-PRIOR')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-PRIOR')).toBeTruthy();

    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-new', reference: 'REF-NEW' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: false,
    };
    rerender(<BalanceOverview supplierId={1001} />);

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.queryByText('REF-PRIOR')).toBeNull();
    expect(screen.getByText('REF-NEW')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-NEW')).toBeTruthy();
  });

  it('shows skeletons only at the 500ms boundary of a slow fetch', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-prior', reference: 'REF-PRIOR' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: true,
    };

    render(<BalanceOverview supplierId={1001} />);

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-PRIOR')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(screen.getAllByTestId('transaction-skeleton')).toHaveLength(3);
    expect(screen.queryByText('REF-PRIOR')).toBeNull();
  });

  it('shows previous data, then skeletons after 500ms, then the updated data when the fetch completes', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse({
        page: 1,
        transactions: [makeTransaction({ id: 'tx-prior', reference: 'REF-PRIOR' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: true,
    };

    const { rerender } = render(<BalanceOverview supplierId={1001} />);

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-PRIOR')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getAllByTestId('transaction-skeleton')).toHaveLength(3);
    expect(screen.queryByText('REF-PRIOR')).toBeNull();

    useTransactionsState = {
      data: okResponse({
        page: 1,
        transactions: [makeTransaction({ id: 'tx-new', reference: 'REF-NEW' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: false,
    };
    rerender(<BalanceOverview supplierId={1001} />);

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.queryByText('REF-PRIOR')).toBeNull();
    expect(screen.getByText('REF-NEW')).toBeTruthy();
  });

  it('does not show skeletons after the delay when the request has failed', () => {
    vi.useFakeTimers();
    useTransactionsState = { isError: true, isFetching: true, isPlaceholderData: true };

    render(<BalanceOverview supplierId={1001} />);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
  });

  it('keeps cached data without skeletons while a cached query refetches', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse({
        transactions: [makeTransaction({ id: 'tx-cached', reference: 'REF-CACHED' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: false,
    };

    render(<BalanceOverview supplierId={1001} />);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('REF-CACHED')).toBeTruthy();
  });

  it('keeps the cached empty state without skeletons while a cached query refetches', () => {
    vi.useFakeTimers();
    useTransactionsState = {
      data: okResponse(),
      isFetching: true,
      isPlaceholderData: false,
    };

    render(<BalanceOverview supplierId={1001} />);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(screen.getByText('No transactions found.')).toBeTruthy();
  });

  it('renders 3 decorative skeleton cards during loading and announces loading', () => {
    useTransactionsState = { isLoading: true, isFetching: true };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.getAllByTestId('transaction-skeleton')).toHaveLength(3);
    expect(screen.queryByText('Loading transactions...')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Loading transactions.');
    expect(screen.queryByText('No transactions found.')).toBeNull();
    expect(screen.queryByText('Failed to load transactions.')).toBeNull();

    const skeleton = screen.getAllByTestId('transaction-skeleton')[0];
    expect(skeleton.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('does not render the empty state when no data has resolved', () => {
    useTransactionsState = {};

    render(<BalanceOverview supplierId={1001} />);

    expect(screen.queryByText('No transactions found.')).toBeNull();
  });

  it('renders the empty state only when data resolves with no transactions', () => {
    useTransactionsState = { data: okResponse() };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(within(region).getByText('No transactions found.')).toBeTruthy();
  });

  it('shows an error state with a retry action instead of the empty state', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    useTransactionsState = { isError: true, refetch };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(within(region).getByText('Failed to load transactions.')).toBeTruthy();
    expect(within(region).queryByText('No transactions found.')).toBeNull();

    await user.click(getButtonByName('Retry'));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('does not render skeleton cards when the request has failed', () => {
    useTransactionsState = { isError: true };

    render(<BalanceOverview supplierId={1001} />);

    const region = screen.getByRole('region', { name: 'Transaction results' });
    expect(screen.queryAllByTestId('transaction-skeleton')).toHaveLength(0);
    expect(within(region).getByText('Failed to load transactions.')).toBeTruthy();
  });

  it('waits for the requested page to render before focusing and scrolling inside the results region', async () => {
    const user = userEvent.setup();

    useTransactionsState = {
      data: okResponse({
        page: 0,
        transactions: [makeTransaction({ id: 'tx-page-1' })],
        totalElements: 25,
        totalPages: 3,
      }),
      isFetching: true,
      isPlaceholderData: true,
    };

    const { rerender } = render(<BalanceOverview supplierId={1001} />);

    await user.click(getButtonByName('Next page'));

    expect(HTMLElement.prototype.scrollTo).not.toHaveBeenCalled();

    useTransactionsState = {
      data: okResponse({
        page: 1,
        transactions: [makeTransaction({ id: 'tx-page-2' })],
        totalElements: 25,
        totalPages: 3,
      }),
    };
    rerender(<BalanceOverview supplierId={1001} />);

    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Transaction results' }));
    expect(screen.getByRole('region', { name: 'Transaction results' }).scrollTo)
      .toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});
