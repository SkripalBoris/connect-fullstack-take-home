import styles from './TransactionCardSkeleton.module.css';

type TransactionCardSkeletonProps = {
  count?: number;
};

export function TransactionCardSkeleton({ count = 3 }: TransactionCardSkeletonProps) {
  return (
    <div className={styles.list} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={styles.card} data-testid="transaction-skeleton">
          <span className={styles.icon} />
          <span className={styles.content}>
            <span className={`${styles.line} ${styles.label}`} />
            <span className={`${styles.line} ${styles.detail}`} />
          </span>
          <span className={styles.right}>
            <span className={`${styles.line} ${styles.amount}`} />
            <span className={`${styles.line} ${styles.badge}`} />
          </span>
        </div>
      ))}
    </div>
  );
}
