import { describe, expect, it } from 'vitest';
import { getDateGroupTotal } from '../getDateGroupTotal';
import { makeTransaction } from '../../test/mock-factories/transaction-mock-factory';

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
