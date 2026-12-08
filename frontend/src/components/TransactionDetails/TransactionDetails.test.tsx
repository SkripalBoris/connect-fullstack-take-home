import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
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

  it('calls onClose when the close button is activated', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<TransactionDetails transaction={makeTransaction()} onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders the shared transaction icon as decorative content in the panel header', () => {
    render(<TransactionDetails transaction={makeTransaction()} onClose={() => {}} />);

    const hero = screen.getByText('Appointment').parentElement;
    const icon = hero?.querySelector('[aria-hidden="true"]');

    expect(icon).toBeTruthy();
    expect(icon?.textContent).toBe('\uD83D\uDC87');
  });

  it('renders the status badge and the formatted amount', () => {
    render(
      <TransactionDetails
        transaction={makeTransaction({ amount: 42, status: 'COMPLETED' })}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('€42.00')).toBeTruthy();
  });

  it('renders the fulfilment date with <time> semantics', () => {
    render(<TransactionDetails transaction={makeTransaction()} onClose={() => {}} />);

    const date = screen.getByText('2026-12-06');

    expect(date.tagName).toBe('TIME');
    expect(date.getAttribute('datetime')).toBe('2026-12-06');
  });

  it('keeps the full value of truncated detail rows in the title attribute', () => {
    const longReference = `REF-${'9'.repeat(120)}`;

    render(
      <TransactionDetails
        transaction={makeTransaction({ reference: longReference })}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(longReference).getAttribute('title')).toBe(longReference);
  });

  it('exposes dialog semantics labelled by the level-2 title', () => {
    render(<TransactionDetails transaction={makeTransaction()} onClose={() => {}} />);

    const dialog = screen.getByRole('dialog', { name: 'Transaction Details' });
    const heading = screen.getByRole('heading', { level: 2, name: 'Transaction Details' });

    expect(dialog.getAttribute('aria-modal')).toBe('false');
    expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.id).toBeTruthy();
  });

  it('moves focus into the dialog, lets Tab leave it, and restores focus on close', async () => {
    const user = userEvent.setup();

    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open details</button>
          {open && (
            <TransactionDetails
              transaction={makeTransaction()}
              onClose={() => setOpen(false)}
            />
          )}
          <button type="button">After details</button>
        </>
      );
    }

    render(<Harness />);

    const openButton = screen.getByRole('button', { name: 'Open details' });
    await user.click(openButton);

    const closeButton = screen.getByRole('button', { name: 'Close' });
    const afterButton = screen.getByRole('button', { name: 'After details' });
    expect(document.activeElement).toBe(closeButton);

    await user.tab();
    expect(document.activeElement).toBe(afterButton);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(closeButton);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(openButton);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(openButton);
  });
});
