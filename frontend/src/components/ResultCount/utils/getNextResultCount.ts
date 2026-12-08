import type { TransactionResultCount } from '../../../types/transaction';

/** Unknown values fall back to 10. */
export function getNextResultCount(rawValue: string): TransactionResultCount {
  if (rawValue === '20') return 20;
  if (rawValue === 'all') return 'all';
  return 10;
}
