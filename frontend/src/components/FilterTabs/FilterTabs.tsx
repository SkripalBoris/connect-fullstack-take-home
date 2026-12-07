import type { TransactionFilter } from '../../types/transaction';
import { getBalanceFilterItems } from '../BalanceOverview/balanceUtils';
import styles from './FilterTabs.module.css';

type FilterTabsProps = {
  activeFilter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
};

export function FilterTabs({ activeFilter, onFilterChange }: FilterTabsProps) {
  const items = getBalanceFilterItems();

  return (
    <div className={styles.tabs} role="group" aria-label="Filter transactions">
      {items.map((item) => (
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
