import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeClosingBalances,
  formatCurrency,
  formatDate,
  getBalanceFilterItems,
  groupTransactionsByDate,
  getClosingBalancesByDate,
  getDateGroupTotal,
  UNKNOWN_DATE_KEY,
} from './balanceUtils';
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

describe('getBalanceFilterItems', () => {
  it('returns the five supported filters with labels', () => {
    expect(getBalanceFilterItems()).toEqual([
      { label: 'All', value: 'all' },
      { label: 'Sales', value: 'sales' },
      { label: 'Balance Payments', value: 'balance_payments' },
      { label: 'Payouts', value: 'payouts' },
      { label: 'Other', value: 'other' },
    ]);
  });
});

describe('groupTransactionsByDate', () => {
  it('groups transactions by fulfilment date, preserving group order', () => {
    const groups = groupTransactionsByDate([
      makeTransaction({ id: 'tx-2', fulfilmentDate: '2026-12-05' }),
      makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06' }),
    ]);

    expect(Array.from(groups.keys())).toEqual(['2026-12-05', '2026-12-06']);
    expect(groups.get('2026-12-06')).toHaveLength(1);
    expect(groups.get('2026-12-05')).toHaveLength(1);
  });

  it('keeps multiple transactions on the same date in one group', () => {
    const groups = groupTransactionsByDate([
      makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06' }),
      makeTransaction({ id: 'tx-2', fulfilmentDate: '2026-12-06' }),
    ]);

    expect(groups.size).toBe(1);
    expect(groups.get('2026-12-06')).toHaveLength(2);
  });

  it('groups transactions with a null fulfilment date under the Unknown date bucket', () => {
    const groups = groupTransactionsByDate([
      makeTransaction({ id: 'tx-1', fulfilmentDate: null, closingBalance: 5 }),
      makeTransaction({ id: 'tx-2', fulfilmentDate: null, closingBalance: 9 }),
    ]);

    expect(Array.from(groups.keys())).toEqual([UNKNOWN_DATE_KEY]);
    expect(groups.get(UNKNOWN_DATE_KEY)).toHaveLength(2);
  });

  it('keeps known-date groups separate from the Unknown date bucket', () => {
    const groups = groupTransactionsByDate([
      makeTransaction({ id: 'tx-1', fulfilmentDate: '2026-12-06' }),
      makeTransaction({ id: 'tx-2', fulfilmentDate: null }),
    ]);

    expect(Array.from(groups.keys())).toEqual(['2026-12-06', UNKNOWN_DATE_KEY]);
    expect(groups.get('2026-12-06')).toHaveLength(1);
    expect(groups.get(UNKNOWN_DATE_KEY)).toHaveLength(1);
  });
});

describe('getDateGroupTotal', () => {
  it('returns zero balance impact for a failed payout', () => {
    expect(
      getDateGroupTotal([makeTransaction({ type: 'PAYOUT', status: 'FAILED', netAmount: 50 })]),
    ).toBe(0);
  });

  it('treats a payout as negative balance impact', () => {
    expect(
      getDateGroupTotal([makeTransaction({ type: 'PAYOUT', status: 'COMPLETED', netAmount: 35.7 })]),
    ).toBe(-35.7);
  });

  // PAYIN is reconciled with the server-authoritative balanceImpact in TransactionService:
  // a paid invoice reduces the balance, and closing balances are computed over the full
  // filtered set server-side. This is the contract, not a page-local recomputation.
  it('treats a paid invoice (PAYIN) as negative balance impact', () => {
    expect(
      getDateGroupTotal([
        makeTransaction({ type: 'PAYIN', status: 'PAID', netAmount: 35.7 }),
      ]),
    ).toBe(-35.7);
  });

  it('treats a completed sales order as positive balance impact', () => {
    expect(getDateGroupTotal([makeTransaction({ type: 'ORDER', status: 'COMPLETED', netAmount: 100 })])).toBe(100);
  });
});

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

describe('formatCurrency', () => {
  it('formats amounts as EUR using en-IE locale', () => {
    expect(formatCurrency(42)).toBe('€42.00');
  });

  it('formats decimal amounts with two decimals', () => {
    expect(formatCurrency(35.7)).toBe('€35.70');
  });

  it('formats thousands with grouping', () => {
    expect(formatCurrency(1234.5)).toBe('€1,234.50');
  });

  it('formats negative amounts', () => {
    expect(formatCurrency(-30)).toBe('-€30.00');
  });
});

describe('formatDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns Today for today', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-12-06')).toBe('Today');
  });

  it('returns Yesterday for yesterday', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-12-05')).toBe('Yesterday');
  });

  it('formats older dates using en-GB', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    expect(formatDate('2026-11-15')).toBe('Sun, 15 Nov 2026');
  });

  // Invalid-date handling is fixed in phase 3: null/unparseable dates render as the
  // explicit 'Unknown date' bucket instead of an Invalid Date.
  it('renders a null date as the Unknown date bucket label', () => {
    expect(formatDate(null)).toBe('Unknown date');
  });

  it('renders an unparseable date as the Unknown date bucket label', () => {
    expect(formatDate('not-a-date')).toBe('Unknown date');
  });
});
