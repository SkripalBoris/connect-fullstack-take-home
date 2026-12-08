import type { TransactionEntry } from '../types/transaction';

/**
 * Per-day closing balances for a (possibly partial) page of transactions.
 *
 * <p>Closing balances are server-authoritative: every transaction entry already carries the
 * running balance computed over the <b>full</b> filtered set (see {@code closingBalance}).
 * Within a date group the entries are ordered newest-first, so the first entry of the group
 * is the chronologically last transaction of that day — i.e. the point at which the day's
 * closing balance is reached. They must never be recomputed page-locally.
 */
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
