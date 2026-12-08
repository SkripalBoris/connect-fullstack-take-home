import type { TransactionFilter } from '../../types/transaction';
import { BALANCE_FILTER_ITEMS } from '../../consts/balanceFilterItems';
import styles from './FilterTabs.module.css';

type FilterTabsProps = {
  activeFilter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
};

export function FilterTabs({ activeFilter, onFilterChange }: FilterTabsProps) {
  return (
    <div className={styles.tabs} role="group" aria-label="Filter transactions">
      {BALANCE_FILTER_ITEMS.map((item) => (
        <button
          key={item.value}
          type="button"
          className={`${styles.tab} ${activeFilter === item.value ? styles.active : ''}`}
          onClick={() => onFilterChange(item.value)}
          aria-pressed={activeFilter === item.value}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
