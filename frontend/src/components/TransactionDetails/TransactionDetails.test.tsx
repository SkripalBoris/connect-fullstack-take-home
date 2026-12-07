import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TransactionDetails } from './TransactionDetails';
import type { TransactionEntry } from '../../types/transaction';

function makeTransaction(overrides: Partial<TransactionEntry> = {}): TransactionEntry {
  return {
    id: 'tx-1',
    type: 'ORDER',
    referenceId: 'ref-1',
    description: 'Test transaction',
    amount: 42,
    netAmount: 35.7,
    feeAmount: 0,
    status: 'COMPLETED',
    fulfilmentDate: '2026-12-06',
    closingBalance: 0,
    ...overrides,
  };
}

describe('TransactionDetails', () => {
  it('renders the transaction details', () => {
    render(<TransactionDetails transaction={makeTransaction({ reference: 'REF-9' })} onClose={() => {}} />);

    expect(screen.getByText('Transaction Details')).toBeTruthy();
    expect(screen.getByText('REF-9')).toBeTruthy();
    expect(screen.getByText('Test transaction')).toBeTruthy();
    expect(screen.getByText('2026-12-06')).toBeTruthy();
    expect(screen.getByText('€35.70')).toBeTruthy();
  });

  it('calls onClose when the Escape key is pressed', () => {
    const onClose = vi.fn();

    render(<TransactionDetails transaction={makeTransaction()} onClose={onClose} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
