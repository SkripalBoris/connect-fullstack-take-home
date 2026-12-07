import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TransactionEntry, TransactionFilter } from '../../types/transaction';
import { useTransactions } from '../../hooks/useTransactions';
import { TRANSACTIONS_PAGE_SIZE } from '../../api/transactions';
import { FilterTabs } from '../FilterTabs/FilterTabs';
import { TransactionsList } from '../TransactionsList/TransactionsList';
import { TransactionDetails } from '../TransactionDetails/TransactionDetails';
import { ErrorBoundary } from './ErrorBoundary';
import styles from './BalanceOverview.module.css';

type BalanceOverviewProps = {
  supplierId: number;
};

export function BalanceOverview({ supplierId }: BalanceOverviewProps) {
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [page, setPage] = useState(0);
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);

  const { data, isLoading, isFetching, isError, refetch } = useTransactions(
    supplierId,
    filter,
    page,
  );

  // Never coerce missing data into an empty list: "no data" is not "no transactions".
  const transactions = data?.transactions;

  const selectedTransaction = useMemo(
    () =>
      transactions && selectedTransactionId
        ? (transactions.find((tx) => tx.id === selectedTransactionId) ?? null)
        : null,
    [transactions, selectedTransactionId],
  );

  useEffect(() => {
    if (!pendingFocusRef.current || isFetching) return;
    pendingFocusRef.current = false;
    resultsRef.current?.focus();
  }, [page, isFetching]);

  // Keep the page behind the modal out of the tab order and the accessibility
  // tree while it is open. useLayoutEffect removes `inert` before the dialog's
  // passive-effect cleanup restores focus to the trigger.
  const isDetailsOpen = selectedTransaction !== null;
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    if (isDetailsOpen) {
      content.setAttribute('inert', '');
    } else {
      content.removeAttribute('inert');
    }

    return () => content.removeAttribute('inert');
  }, [isDetailsOpen]);

  const handleFilterChange = useCallback((nextFilter: TransactionFilter) => {
    setFilter(nextFilter);
    setPage(0);
  }, []);

  const goToPage = useCallback((nextPage: number) => {
    pendingFocusRef.current = true;
    setPage(nextPage);
  }, []);

  const goToPreviousPage = useCallback(() => {
    pendingFocusRef.current = true;
    setPage((current) => Math.max(0, current - 1));
  }, []);

  const goToNextPage = useCallback(() => {
    pendingFocusRef.current = true;
    setPage((current) => current + 1);
  }, []);

  const handleTransactionClick = useCallback((tx: TransactionEntry) => {
    setSelectedTransactionId(tx.id);
  }, []);

  const handleCloseDetails = useCallback(() => {
    setSelectedTransactionId(null);
  }, []);

  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const totalPages = data ? data.totalPages : 0;
  const totalElements = data ? data.totalElements : 0;
  const pageSize = data ? data.size : TRANSACTIONS_PAGE_SIZE;
  const currentPage = data ? data.page : page;
  const visibleCount = transactions ? transactions.length : 0;
  const isPrevDisabled = page <= 0;
  const isNextDisabled = !data || page >= totalPages - 1;

  let liveMessage: string;
  if (isLoading) {
    liveMessage = 'Loading transactions.';
  } else if (isError) {
    liveMessage = 'Failed to load transactions.';
  } else if (!data) {
    liveMessage = 'Loading transactions.';
  } else if (isFetching) {
    liveMessage = 'Updating transactions.';
  } else if (totalElements === 0) {
    liveMessage = 'No transactions found.';
  } else {
    const from = visibleCount > 0 ? currentPage * pageSize + 1 : 1;
    const to = currentPage * pageSize + visibleCount;
    liveMessage = `Page ${currentPage + 1} of ${totalPages}. Showing ${from} to ${to} of ${totalElements} transactions.`;
  }

  const pageNumbers = useMemo(
    () => Array.from({ length: Math.max(0, totalPages) }, (_, index) => index),
    [totalPages],
  );

  return (
    <>
      <div ref={contentRef} className={styles.container}>
        <h1 className={styles.heading}>Balance Overview</h1>

        <FilterTabs activeFilter={filter} onFilterChange={handleFilterChange} />

        <div
          ref={resultsRef}
          className={styles.results}
          role="region"
          aria-label="Transaction results"
          aria-busy={isFetching}
          tabIndex={-1}
        >
          <ErrorBoundary onRetry={handleRetry}>
            {isLoading && <div className={styles.state}>Loading transactions...</div>}

            {!isLoading && isError && (
              <div className={styles.state}>
                <p>Failed to load transactions.</p>
                <button
                  type="button"
                  className={styles.retryButton}
                  onClick={handleRetry}
                >
                  Retry
                </button>
              </div>
            )}

            {!isLoading && !isError && transactions && transactions.length === 0 && (
              <div className={styles.state}>No transactions found.</div>
            )}

            {!isLoading && !isError && transactions && transactions.length > 0 && (
              <TransactionsList
                transactions={transactions}
                onTransactionClick={handleTransactionClick}
              />
            )}
          </ErrorBoundary>
        </div>

        <div className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
          {liveMessage}
        </div>

        {data && data.totalPages > 1 && (
          <nav className={styles.pagination} aria-label="Transaction pages">
            <button
              type="button"
              className={styles.pageButton}
              onClick={goToPreviousPage}
              disabled={isPrevDisabled}
              aria-label="Previous page"
            >
              &lsaquo;
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                className={`${styles.pageButton} ${
                  pageNumber === page ? styles.activePage : ''
                }`}
                onClick={() => goToPage(pageNumber)}
                aria-disabled={pageNumber === page}
                aria-current={pageNumber === page ? 'page' : undefined}
                aria-label={`Go to page ${pageNumber + 1}`}
              >
                {pageNumber + 1}
              </button>
            ))}
            <button
              type="button"
              className={styles.pageButton}
              onClick={goToNextPage}
              disabled={isNextDisabled}
              aria-label="Next page"
            >
              &rsaquo;
            </button>
          </nav>
        )}
      </div>

      {selectedTransaction && (
        <TransactionDetails
          transaction={selectedTransaction}
          onClose={handleCloseDetails}
        />
      )}
    </>
  );
}
