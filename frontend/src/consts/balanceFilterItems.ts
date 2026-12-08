import type { TransactionFilter } from '../types/transaction';

type BalanceFilterItem = {
  label: string;
  value: TransactionFilter;
};

export const BALANCE_FILTER_ITEMS = [
  { label: 'All', value: 'all' },
  { label: 'Sales', value: 'sales' },
  { label: 'Balance Payments', value: 'balance_payments' },
  { label: 'Payouts', value: 'payouts' },
  { label: 'Other', value: 'other' },
] as const satisfies readonly BalanceFilterItem[];
