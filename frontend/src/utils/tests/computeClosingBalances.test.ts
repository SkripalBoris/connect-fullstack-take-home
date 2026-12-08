import { describe, expect, it } from 'vitest';
import type { TransactionEntry } from '../../types/transaction';
import { computeClosingBalances } from '../computeClosingBalances';
import { UNKNOWN_DATE_KEY } from '../../consts/unknownDateKey';
import { makeTransaction } from '../../test/mock-factories/transaction-mock-factory';

describe('computeClosingBalances', () => {
  it('accumulates closing balances from the oldest date to the newest', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [makeTransaction({ id: 'tx-2', type: 'PAYOUT', status: 'COMPLETED', netAmount: 30 })]],
      ['2026-12-05', [makeTransaction({ id: 'tx-1', type: 'ORDER', status: 'COMPLETED', netAmount: 100 })]],
    ]);

    const balances = computeClosingBalances(grouped);

    expect(balances.get('2026-12-05')).toBe(100);
    expect(balances.get('2026-12-06')).toBe(70);
  });

  // computeClosingBalances only has a defined meaning for a complete filtered set: every
  // transaction affecting the balance is present. It is not a page-local closing balance and
  // must not be used for partial pages (the app uses getClosingBalancesByDate there). These
  // tests cover the complete-set contract only; they do not pin page-local behaviour.
  it('computes per-day closing balances over a complete filtered set', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [
        makeTransaction({ id: 'tx-4', type: 'PAYOUT', status: 'COMPLETED', netAmount: 30 }),
        makeTransaction({ id: 'tx-3', type: 'ORDER', status: 'COMPLETED', netAmount: 100 }),
      ]],
      ['2026-12-05', [
        makeTransaction({ id: 'tx-2', type: 'PAYIN', status: 'PAID', netAmount: 20 }),
        makeTransaction({ id: 'tx-1', type: 'ORDER', status: 'COMPLETED', netAmount: 50 }),
      ]],
    ]);

    const balances = computeClosingBalances(grouped);

    expect(balances.get('2026-12-05')).toBe(30);
    expect(balances.get('2026-12-06')).toBe(100);
  });

  it('includes the Unknown date bucket in the accumulated running total', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [makeTransaction({ id: 'tx-2', type: 'ORDER', netAmount: 10 })]],
      [UNKNOWN_DATE_KEY, [makeTransaction({ id: 'tx-1', fulfilmentDate: null, type: 'ORDER', netAmount: 5 })]],
    ]);

    const balances = computeClosingBalances(grouped);

    expect(balances.get(UNKNOWN_DATE_KEY)).toBe(5);
    expect(balances.get('2026-12-06')).toBe(15);
  });
});
