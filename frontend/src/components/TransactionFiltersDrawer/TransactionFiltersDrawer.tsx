import { useEffect, useId, useRef, useState } from 'react';
import {
  TRANSACTION_CUSTOMER_TYPES,
  TRANSACTION_STATUSES,
  type TransactionCustomerType,
  type TransactionFilters,
} from '../../types/transaction';
import { getStatusLabel } from '../../utils/transactionCardUtils';
import { MultiSelectFilter } from '../MultiSelectFilter/MultiSelectFilter';
import styles from './TransactionFiltersDrawer.module.css';

type TransactionFiltersDrawerProps = {
  filters: TransactionFilters;
  onApply: (filters: TransactionFilters) => void;
};

const customerTypeLabels: Record<TransactionCustomerType, string> = {
  NEW: 'New Customers',
  CURRENT: 'Current Customers',
};

export function TransactionFiltersDrawer({ filters, onApply }: TransactionFiltersDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [statuses, setStatuses] = useState(filters.statuses);
  const [customerTypes, setCustomerTypes] = useState(filters.customerTypes);
  const hasActiveFilters = filters.statuses.length > 0 || filters.customerTypes.length > 0;
  const dialogId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
      }
      if (event.key !== 'Tab') return;

      const controls = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [],
      );
      const firstControl = controls[0];
      const lastControl = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault();
        lastControl?.focus();
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault();
        firstControl?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  const openDrawer = () => {
    setStatuses([...filters.statuses]);
    setCustomerTypes([...filters.customerTypes]);
    setIsOpen(true);
  };

  const closeDrawer = () => setIsOpen(false);
  const applyFilters = () => {
    onApply({ statuses, customerTypes });
    closeDrawer();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={isOpen}
        aria-controls={dialogId}
        aria-haspopup="dialog"
        aria-label={hasActiveFilters ? 'Filters (active)' : 'Filters'}
        onClick={openDrawer}
      >
        Filters
        {hasActiveFilters && (
          <span className={styles.activeIndicator} aria-hidden="true" />
        )}
      </button>
      {isOpen && (
        <div className={styles.overlay} onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}>
          <section
            ref={panelRef}
            id={dialogId}
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${dialogId}-title`}
          >
            <header className={styles.header}>
              <h2 id={`${dialogId}-title`} className={styles.title}>Filters</h2>
              <button
                ref={closeRef}
                type="button"
                className={styles.closeButton}
                aria-label="Close filters"
                onClick={closeDrawer}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </header>

            <div className={styles.groups}>
              <div className={styles.group}>
                <MultiSelectFilter
                  label="Status"
                  allLabel="All statuses"
                  options={TRANSACTION_STATUSES.map((status) => ({
                    value: status,
                    label: getStatusLabel(status),
                  }))}
                  selectedValues={statuses}
                  onChange={setStatuses}
                />
              </div>

              <div className={styles.group}>
                <MultiSelectFilter
                  label="Customer type"
                  allLabel="All customer types"
                  options={TRANSACTION_CUSTOMER_TYPES.map((customerType) => ({
                    value: customerType,
                    label: customerTypeLabels[customerType],
                  }))}
                  selectedValues={customerTypes}
                  onChange={setCustomerTypes}
                />
              </div>
            </div>

            <footer className={styles.footer}>
              <button
                type="button"
                className={styles.resetButton}
                onClick={() => {
                  setStatuses([]);
                  setCustomerTypes([]);
                }}
              >
                Reset
              </button>
              <button type="button" className={styles.applyButton} onClick={applyFilters}>
                Apply filters
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}