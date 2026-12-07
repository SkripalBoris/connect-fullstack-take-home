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

  it('renders an empty state when there are no transactions', () => {
    render(<TransactionsList transactions={[]} onTransactionClick={() => {}} />);

    expect(screen.getByText('No transactions found.')).toBeTruthy();
  });

  it('places the Unknown date bucket after known dates', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));

    render(
      <TransactionsList
        transactions={[
          makeTransaction({ id: 'tx-unknown', fulfilmentDate: null }),
          makeTransaction({ id: 'tx-known', fulfilmentDate: '2026-12-06' }),
        ]}
        onTransactionClick={() => {}}
      />,
    );

    const labels = screen
      .getAllByText(/^(Today|Unknown date)$/)
      .map((element) => element.textContent);

    expect(labels).toEqual(['Today', 'Unknown date']);
  });

  it('renders each date group as a level-2 heading wrapping a machine-readable <time>', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    render(
      <TransactionsList
        transactions={[makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06' })]}
        onTransactionClick={() => {}}
      />,
    );

    const heading = screen.getByRole('heading', { level: 2 });
    const time = screen.getByText('Today') as HTMLTimeElement;

    expect(heading.contains(time)).toBe(true);
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('datetime')).toBe('2026-12-06');
  });

  it('does not emit a <time> element for the Unknown date bucket', () => {
    render(
      <TransactionsList
        transactions={[makeTransaction({ id: 'tx-1', fulfilmentDate: null })]}
        onTransactionClick={() => {}}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Unknown date' })).toBeTruthy();
    expect(document.querySelector('time')).toBeNull();
  });

  it('renders the transaction cards as a ul of li items', () => {
    render(
      <TransactionsList
        transactions={[
          makeTransaction({ id: 'tx-1' }),
          makeTransaction({ id: 'tx-2', description: 'Second' }),
        ]}
        onTransactionClick={() => {}}
      />,
    );

    const list = screen.getByRole('list');
    expect(list.tagName).toBe('UL');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items.every((item) => item.tagName === 'LI')).toBe(true);
    expect(items.every((item) => item.querySelector('button'))).toBe(true);
  });
});
