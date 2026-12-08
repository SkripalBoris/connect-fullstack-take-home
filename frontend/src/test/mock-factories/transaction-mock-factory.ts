import type { TransactionEntry } from '../../types/transaction';

const defaultTransaction: TransactionEntry = {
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
};

export function makeTransaction(overrides: Partial<TransactionEntry> = {}): TransactionEntry {
  return { ...defaultTransaction, ...overrides };
}
