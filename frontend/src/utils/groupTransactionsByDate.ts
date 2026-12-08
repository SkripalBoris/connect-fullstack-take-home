import type { TransactionEntry } from '../types/transaction';
import { UNKNOWN_DATE_KEY } from '../consts/unknownDateKey';

export function groupTransactionsByDate(
  transactions: TransactionEntry[],
): Map<string, TransactionEntry[]> {
  const groups = new Map<string, TransactionEntry[]>();

  for (const tx of transactions) {
    const date = tx.fulfilmentDate ?? UNKNOWN_DATE_KEY;
    const existing = groups.get(date);
    if (existing) {
      existing.push(tx);
    } else {
      groups.set(date, [tx]);
    }
  }

  return groups;
}
