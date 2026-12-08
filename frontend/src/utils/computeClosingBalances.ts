import type { TransactionEntry } from '../types/transaction';
import { getDateGroupTotal } from './getDateGroupTotal';

export function computeClosingBalances(
  grouped: Map<string, TransactionEntry[]>,
): Map<string, number> {
  const dates = Array.from(grouped.keys());
  // dates are newest-first; reverse to accumulate from oldest
  const oldestFirst = [...dates].reverse();
  const balances = new Map<string, number>();
  let running = 0;
  for (const date of oldestFirst) {
    const dayNet = getDateGroupTotal(grouped.get(date)!);
    running += dayNet;
    balances.set(date, running);
  }
  return balances;
}
