import type { TransactionEntry } from '../types/transaction';

function balanceImpact(tx: TransactionEntry): number {
  // Failed payouts never went through — no balance impact
  if (tx.type === 'PAYOUT' && tx.status === 'FAILED') return 0;
  // Payouts and paid invoices are money leaving the account
  if (tx.type === 'PAYOUT' || tx.type === 'PAYIN') return -tx.netAmount;
  return tx.netAmount;
}

export function getDateGroupTotal(transactions: TransactionEntry[]): number {
  return transactions.reduce((sum, tx) => sum + balanceImpact(tx), 0);
}
