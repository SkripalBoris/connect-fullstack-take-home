import type { TransactionEntry } from '../types/transaction';

/** Uses the newest entry's server-computed balance for each date group. */
export function getClosingBalancesByDate(
  grouped: Map<string, TransactionEntry[]>,
): Map<string, number> {
  const closingBalances = new Map<string, number>();

  for (const [date, group] of grouped) {
    const newest = group[0];
    closingBalances.set(date, newest ? newest.closingBalance : 0);
  }

  return closingBalances;
}
