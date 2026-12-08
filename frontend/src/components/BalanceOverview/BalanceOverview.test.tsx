import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BalanceOverview } from './BalanceOverview';
import { useTransactions } from '../../hooks/useTransactions';
import type { TransactionEntry, TransactionListResponse } from '../../types/transaction';

vi.mock('../../hooks/useTransactions', () => ({
  useTransactions: vi.fn(),
}));

const mockedUseTransactions = vi.mocked(useTransactions);

function getButtonByName(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

function makeTransaction(overrides: Partial<TransactionEntry> = {}): TransactionEntry {
  return {
    id: 'tx-1',
    type: 'ORDER',
    referenceId: 'ref-1',
    description: 'Test transaction',
    amount: 100,
    netAmount: 100,
    feeAmount: 0,
    status: 'COMPLETED',
    fulfilmentDate: '2026-12-06',
    closingBalance: 150,
    ...overrides,
  };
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
  isError?: boolean;
};

let useTransactionsState: UseTransactionsState = {};

beforeEach(() => {
  vi.clearAllMocks();
  useTransactionsState = {};
  mockedUseTransactions.mockImplementation(
    () =>
      ({
        data: useTransactionsState.data,
        isLoading: useTransactionsState.isLoading ?? false,
        isError: useTransactionsState.isError ?? false,
      }) as unknown as ReturnType<typeof useTransactions>,
  );
});

describe('BalanceOverview', () => {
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
  });

  it('disables previous on the first page, the current page button, and keeps next enabled', () => {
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
    expect(getButtonByName('Go to page 1').disabled).toBe(true);
    expect(getButtonByName('Go to page 2').disabled).toBe(false);
    expect(getButtonByName('Go to page 3').disabled).toBe(false);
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

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 1);
    expect(getButtonByName('Go to page 2').getAttribute('aria-current')).toBe('page');
    expect(getButtonByName('Go to page 2').disabled).toBe(true);
    expect(getButtonByName('Previous page').disabled).toBe(false);

    await user.click(getButtonByName('Previous page'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 0);
    expect(getButtonByName('Go to page 1').getAttribute('aria-current')).toBe('page');
    expect(getButtonByName('Go to page 1').disabled).toBe(true);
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

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 2);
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
    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'all', 1);

    await user.click(screen.getByText('Payouts'));

    expect(mockedUseTransactions).toHaveBeenLastCalledWith(1001, 'payouts', 0);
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
});
