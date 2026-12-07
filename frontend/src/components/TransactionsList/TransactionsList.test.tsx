import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TransactionsList } from './TransactionsList';
import type { TransactionEntry } from '../../types/transaction';
import { formatCurrency } from '../BalanceOverview/balanceUtils';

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

describe('TransactionsList', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders transactions grouped by fulfilment date', () => {
    render(
      <TransactionsList
        transactions={[
          makeTransaction({ id: 'tx-2', fulfilmentDate: '2026-12-05', description: 'Second transaction' }),
          makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06', description: 'First transaction' }),
        ]}
        onTransactionClick={() => {}}
      />,
    );

    expect(screen.getByText('First transaction')).toBeTruthy();
    expect(screen.getByText('Second transaction')).toBeTruthy();
    expect(screen.getAllByText('€100.00')).toHaveLength(2);
  });

  it('renders an Unknown date bucket for transactions without a fulfilment date', () => {
    render(
      <TransactionsList
        transactions={[makeTransaction({ id: 'tx-1', fulfilmentDate: null, closingBalance: 42 })]}
        onTransactionClick={() => {}}
      />,
    );

    expect(screen.getByText('Unknown date')).toBeTruthy();
    expect(screen.getByText(formatCurrency(42))).toBeTruthy();
  });

  it('renders known-date and Unknown date buckets together without crashing', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));

    render(
      <TransactionsList
        transactions={[
          makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06' }),
          makeTransaction({ id: 'tx-2', fulfilmentDate: null }),
        ]}
        onTransactionClick={() => {}}
      />,
    );

    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Unknown date')).toBeTruthy();
  });
});
