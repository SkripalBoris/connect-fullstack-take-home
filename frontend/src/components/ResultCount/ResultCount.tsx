import type { TransactionResultCount } from '../../types/transaction';
import { getNextResultCount } from './utils/getNextResultCount';
import styles from './ResultCount.module.css';

type ResultCountProps = {
  value: TransactionResultCount;
  onChange: (value: TransactionResultCount) => void;
};

const RESULT_COUNT_ID = 'transaction-result-count';

export function ResultCount({ value, onChange }: ResultCountProps) {
  return (
    <div className={styles.resultCount}>
      <label className={styles.resultCountLabel} htmlFor={RESULT_COUNT_ID}>
        Number of results
      </label>
      <select
        id={RESULT_COUNT_ID}
        className={styles.resultCountSelect}
        value={String(value)}
        onChange={(event) => {
          const nextValue = getNextResultCount(event.target.value);
          if (nextValue !== value) onChange(nextValue);
        }}
        aria-label="Number of results"
      >
        <option value="10">10</option>
        <option value="20">20</option>
        <option value="all">all</option>
      </select>
    </div>
  );
}
