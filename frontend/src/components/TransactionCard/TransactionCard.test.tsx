import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TransactionCard } from './TransactionCard';
import type { TransactionEntry } from '../../types/transaction';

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
    closingBalance: 0,
    ...overrides,
  };
}

describe('TransactionCard', () => {
  it('renders the display label, reference and formatted amount', () => {
    render(
      <TransactionCard
        transaction={makeTransaction({ reference: 'REF-1', amount: 100, netAmount: 100 })}
        onClick={() => {}}
      />,
    );

    expect(screen.getByText('Appointment')).toBeTruthy();
    expect(screen.getByText('REF-1')).toBeTruthy();
    expect(screen.getByText('€100.00')).toBeTruthy();
  });

  it('renders the status label', () => {
    render(<TransactionCard transaction={makeTransaction({ status: 'FAILED' })} onClick={() => {}} />);

    expect(screen.getByText('Failed')).toBeTruthy();
  });

  it('invokes onClick with the transaction when clicked', () => {
    const onClick = vi.fn();
    const transaction = makeTransaction({ id: 'tx-9' });

    render(<TransactionCard transaction={transaction} onClick={onClick} />);

    fireEvent.click(screen.getByText('Test transaction'));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledWith(transaction);
  });

  it('is a native button that can be activated with the keyboard', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<TransactionCard transaction={makeTransaction()} onClick={onClick} />);

    await user.tab();
    expect(screen.getByRole('button')).toBe(document.activeElement);

    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('hides the decorative icon from assistive technology', () => {
    render(<TransactionCard transaction={makeTransaction()} onClick={() => {}} />);

    expect(screen.getByText('\uD83D\uDC87').getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes label, reference, amount and status in the button accessible name', () => {
    render(
      <TransactionCard
        transaction={makeTransaction({ reference: 'REF-1', amount: 100, status: 'FAILED' })}
        onClick={() => {}}
      />,
    );

    expect(screen.getByRole('button')).toHaveAccessibleName('Appointment REF-1 €100.00 Failed');
  });
});
