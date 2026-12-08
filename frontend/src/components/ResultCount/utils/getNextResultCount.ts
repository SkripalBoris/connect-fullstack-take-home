import type { TransactionResultCount } from '../../../types/transaction';

/**
 * Map the raw `<select>` value to a supported result count.
 * Unknown values fall back to the default of 10.
 */
export function getNextResultCount(rawValue: string): TransactionResultCount {
  if (rawValue === '20') return 20;
  if (rawValue === 'all') return 'all';
  return 10;
}
