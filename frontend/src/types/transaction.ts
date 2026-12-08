export type TransactionType = 'ORDER' | 'PAYIN' | 'PAYOUT' | 'OTHER';

export type TransactionStatus =
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED'
  | 'PAID'
  | 'RECEIVED'
  | 'REFUNDED'
  | 'REVERSED';

export type TransactionEntry = {
  id: string;
  type: TransactionType;
  referenceId: string;
  reference?: string;
  description: string;
  amount: number;
  netAmount: number;
  feeAmount: number;
  status: TransactionStatus;
  paymentMethod?: string;
  fulfilmentDate: string | null;
  newCustomer?: boolean;
  closingBalance: number;
};

export type TransactionListResponse = {
  transactions: TransactionEntry[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type TransactionFilter = 'all' | 'sales' | 'balance_payments' | 'payouts' | 'other';

export type TransactionResultCount = 10 | 20 | 'all';
