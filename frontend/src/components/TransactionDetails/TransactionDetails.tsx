import type { TransactionEntry } from '../../types/transaction';
import { formatCurrency } from '../BalanceOverview/balanceUtils';
import { getTransactionDisplay, getStatusLabel, getStatusClass } from '../TransactionCard/transactionCardUtils';
import styles from './TransactionDetails.module.css';
import { useEffect, useId, useRef } from 'react';

type TransactionDetailsProps = {
  transaction: TransactionEntry;
  onClose: () => void;
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function TransactionDetails({ transaction, onClose }: TransactionDetailsProps) {
  const display = getTransactionDisplay(transaction.type, transaction.status);
  const statusClass = getStatusClass(transaction.status);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();

    return () => {
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const panel = panelRef.current;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const isInside = active instanceof HTMLElement && panel.contains(active);

      if (event.shiftKey && (active === first || !isInside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !isInside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>Transaction Details</h2>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.hero}>
            <span className={styles.heroIcon} aria-hidden="true">{display.icon}</span>
            <span className={styles.heroLabel}>{display.label}</span>
            <span className={`${styles.heroBadge} ${styles[statusClass]}`}>
              {getStatusLabel(transaction.status)}
            </span>
          </div>

          <div className={styles.amount}>
            {formatCurrency(transaction.amount)}
          </div>

          <div className={styles.rows}>
            {transaction.reference && (
              <DetailRow label="Reference" value={transaction.reference} />
            )}
            <DetailRow label="Description" value={transaction.description} />
            <DetailRow
              label="Date"
              value={transaction.fulfilmentDate ?? ''}
              dateTime={transaction.fulfilmentDate ?? undefined}
            />
            <DetailRow label="Net Amount" value={formatCurrency(transaction.netAmount)} />

            {transaction.paymentMethod && (
              <DetailRow
                label="Payment Method"
                value={formatPaymentMethod(transaction.paymentMethod)}
              />
            )}

            {transaction.type === 'ORDER' && transaction.feeAmount > 0 && (
              <DetailRow
                label="Commission"
                value={`${formatCurrency(transaction.feeAmount)} (${formatCommissionPercent(transaction.feeAmount, transaction.amount)})`}
              />
            )}

            {transaction.type === 'ORDER' && (
              <DetailRow
                label="New Customer"
                value={transaction.newCustomer ? 'Yes' : 'No'}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  dateTime,
}: {
  label: string;
  value: string;
  dateTime?: string;
}) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>
        {dateTime && value ? <time dateTime={dateTime}>{value}</time> : value}
      </span>
    </div>
  );
}

function formatPaymentMethod(method: string): string {
  return method.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCommissionPercent(fee: number, gross: number): string {
  if (gross === 0) return '0%';
  const pct = (fee / gross) * 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}
