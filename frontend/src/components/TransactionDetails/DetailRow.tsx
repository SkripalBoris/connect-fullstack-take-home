import styles from './TransactionDetails.module.css';

type DetailRowProps = {
  label: string;
  value: string;
  dateTime?: string;
};

export function DetailRow({ label, value, dateTime }: DetailRowProps) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue} title={value}>
        {dateTime && value ? <time dateTime={dateTime}>{value}</time> : value}
      </span>
    </div>
  );
}
