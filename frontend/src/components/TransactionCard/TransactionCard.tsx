import type { TransactionEntry } from '../../types/transaction';
import { formatCurrency } from '../../utils/formatCurrency';
import { getTransactionDisplay, getStatusLabel, getStatusClass } from '../../utils/transactionCardUtils';
import styles from './TransactionCard.module.css';

type TransactionCardProps = {
  transaction: TransactionEntry;
  onClick: (transaction: TransactionEntry) => void;
};

export function TransactionCard({ transaction, onClick }: TransactionCardProps) {
  const display = getTransactionDisplay(transaction.type, transaction.status);
  const statusClass = getStatusClass(transaction.status);
  const isNegative = transaction.amount < 0;
  const detailText = transaction.reference || transaction.description;

  return (
    // No `aria-label`: the visible label, reference, amount and status together
    // form the accessible name, so screen reader users get the same information.
    <button type="button" className={styles.card} onClick={() => onClick(transaction)}>
      <span className={styles.icon} aria-hidden="true">
        {display.icon}
      </span>
      <span className={styles.content}>
        <span className={styles.label}>{display.label}</span>
        <span className={styles.detail} title={detailText}>
          {detailText}
        </span>
      </span>
      <span className={styles.right}>
        <span className={`${styles.amount} ${isNegative ? styles.negative : ''}`}>
          {formatCurrency(transaction.amount)}
        </span>
        <span className={`${styles.badge} ${styles[statusClass]}`}>
          {getStatusLabel(transaction.status)}
        </span>
      </span>
    </button>
  );
}
