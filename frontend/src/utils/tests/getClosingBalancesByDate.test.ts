import { describe, expect, it } from 'vitest';
import type { TransactionEntry } from '../../types/transaction';
import { getClosingBalancesByDate } from '../getClosingBalancesByDate';
import { UNKNOWN_DATE_KEY } from '../../consts/unknownDateKey';
import { makeTransaction } from '../../test/mock-factories/transaction-mock-factory';

describe('getClosingBalancesByDate', () => {
  it('returns the server-provided closing balance of the newest transaction in each day group', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [makeTransaction({ id: 'tx-2', closingBalance: 70 })]],
      ['2026-12-05', [makeTransaction({ id: 'tx-1', closingBalance: 100 })]],
    ]);

    const balances = getClosingBalancesByDate(grouped);

    expect(balances.get('2026-12-05')).toBe(100);
    expect(balances.get('2026-12-06')).toBe(70);
  });

  it('uses the first entry of a day group (newest-first) as that day closing balance', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [
        makeTransaction({ id: 'tx-2', closingBalance: 70 }),
        makeTransaction({ id: 'tx-3', closingBalance: 90 }),
      ]],
    ]);

    expect(getClosingBalancesByDate(grouped).get('2026-12-06')).toBe(70);
  });

  it('reads closing balances from the server payload instead of recomputing them page-locally', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [makeTransaction({ id: 'tx-2', closingBalance: 70 })]],
    ]);

    const balances = getClosingBalancesByDate(grouped);

    expect(balances.size).toBe(1);
    expect(balances.get('2026-12-06')).toBe(70);
  });

  it('uses the full filtered set server balance, never a page-local net amount', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      ['2026-12-06', [
        makeTransaction({ id: 'tx-3', netAmount: 10, closingBalance: 70 }),
        makeTransaction({ id: 'tx-2', netAmount: 500, closingBalance: 60 }),
      ]],
      ['2026-12-05', [makeTransaction({ id: 'tx-1', netAmount: 100, closingBalance: 50 })]],
    ]);

    expect(Array.from(getClosingBalancesByDate(grouped).entries())).toEqual([
      ['2026-12-06', 70],
      ['2026-12-05', 50],
    ]);
  });

  it('maps the Unknown date bucket to its server-provided closing balance', () => {
    const grouped = new Map<string, TransactionEntry[]>([
      [UNKNOWN_DATE_KEY, [makeTransaction({ id: 'tx-1', closingBalance: 42 })]],
    ]);

    expect(getClosingBalancesByDate(grouped).get(UNKNOWN_DATE_KEY)).toBe(42);
  });
});
