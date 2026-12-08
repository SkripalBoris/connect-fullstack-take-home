import {
  createEnumArrayParam,
  createEnumParam,
  NumberParam,
  StringParam,
  withDefault,
} from 'use-query-params';
import {
  TRANSACTION_CUSTOMER_TYPES,
  TRANSACTION_STATUSES,
  type TransactionFilter,
} from '../types/transaction';

const TRANSACTION_FILTERS: TransactionFilter[] = [
  'all',
  'sales',
  'balance_payments',
  'payouts',
  'other',
];

export const sharedViewParamConfig = {
  page: withDefault(NumberParam, 0),
  tab: withDefault(createEnumParam(TRANSACTION_FILTERS), 'all'),
  fromDate: StringParam,
  toDate: StringParam,
  status: createEnumArrayParam(TRANSACTION_STATUSES),
  customerType: createEnumArrayParam(TRANSACTION_CUSTOMER_TYPES),
};
