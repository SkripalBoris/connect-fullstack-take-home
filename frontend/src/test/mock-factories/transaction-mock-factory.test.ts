import { describe, expect, it } from 'vitest';
import type { TransactionEntry } from '../../types/transaction';
import { makeTransaction } from './transaction-mock-factory';

describe('makeTransaction', () => {
  it('returns a fresh, independent TransactionEntry on each call', () => {
    const first = makeTransaction();
    const second = makeTransaction();

    expect(first).not.toBe(second);
    expect(first).toEqual(second);

    first.amount = 999;
    expect(second.amount).toBe(100);
  });

  it('applies supplied overrides on top of the shared defaults', () => {
    const transaction = makeTransaction({ id: 'tx-9', netAmount: 35.7 });

    expect(transaction.id).toBe('tx-9');
    expect(transaction.netAmount).toBe(35.7);
    expect(transaction.amount).toBe(100);
  });

  it('does not mutate the overrides object passed by the caller', () => {
    const overrides: Partial<TransactionEntry> = { id: 'tx-9' };

    const transaction = makeTransaction(overrides);

    expect(transaction.id).toBe('tx-9');
    expect(overrides).toEqual({ id: 'tx-9' });
  });

  it('keeps shared defaults intact after calls that supplied overrides', () => {
    const overridden = makeTransaction({ id: 'tx-9', closingBalance: 42 });
    const baseline = makeTransaction();

    expect(overridden.closingBalance).toBe(42);
    expect(baseline.id).toBe('tx-1');
    expect(baseline.closingBalance).toBe(0);
  });
});
