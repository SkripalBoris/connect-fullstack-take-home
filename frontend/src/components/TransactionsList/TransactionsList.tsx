import { useMemo } from 'react';
import type { TransactionEntry } from '../../types/transaction';
import { UNKNOWN_DATE_KEY } from '../../consts/unknownDateKey';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { getClosingBalancesByDate } from '../../utils/getClosingBalancesByDate';
import { groupTransactionsByDate } from '../../utils/groupTransactionsByDate';
import { TransactionCard } from '../TransactionCard/TransactionCard';
import styles from './TransactionsList.module.css';

type TransactionsListProps = {
  transactions: TransactionEntry[];
  onTransactionClick: (transaction: TransactionEntry) => void;
};

export function TransactionsList({
  transactions,
  onTransactionClick,
}: TransactionsListProps) {
  const grouped = useMemo(
    () => groupTransactionsByDate(transactions),
    [transactions],
  );

  // The Unknown date bucket always comes last, regardless of server ordering.
  const orderedGroups = useMemo(() => {
    const groups = Array.from(grouped.entries());
    return [
      ...groups.filter(([date]) => date !== UNKNOWN_DATE_KEY),
      ...groups.filter(([date]) => date === UNKNOWN_DATE_KEY),
    ];
  }, [grouped]);

  const closingBalances = useMemo(
    () => getClosingBalancesByDate(grouped),
    [grouped],
  );

  if (transactions.length === 0) {
    return <p className={styles.empty}>No transactions found.</p>;
  }

  return (
    <div className={styles.list}>
      {orderedGroups.map(([date, group]) => (
        <div key={date} className={styles.dateGroup}>
          <div className={styles.dateHeader}>
            <h2 className={styles.dateLabel}>
              {date === UNKNOWN_DATE_KEY ? (
                // No <time>: "Unknown date" is not a valid datetime value.
                UNKNOWN_DATE_KEY
              ) : (
                <time dateTime={date}>{formatDate(date)}</time>
              )}
            </h2>
            <span className={styles.dateTotal}>
              <span className={styles.dateTotalLabel}>Balance</span>
              {formatCurrency(closingBalances.get(date) ?? 0)}
            </span>
          </div>
          <ul className={styles.cards}>
            {group.map((tx) => (
              <li key={tx.id}>
                <TransactionCard
                  transaction={tx}
                  onClick={onTransactionClick}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
