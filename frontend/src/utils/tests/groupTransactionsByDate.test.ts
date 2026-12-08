import { describe, expect, it } from 'vitest';
import { groupTransactionsByDate } from '../groupTransactionsByDate';
import { UNKNOWN_DATE_KEY } from '../../consts/unknownDateKey';
import { makeTransaction } from '../../test/mock-factories/transaction-mock-factory';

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
