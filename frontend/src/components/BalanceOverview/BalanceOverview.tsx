import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TransactionEntry, TransactionFilter, TransactionResultCount } from '../../types/transaction';
import { useTransactions } from '../../hooks/useTransactions';
import { TRANSACTIONS_PAGE_SIZE } from '../../api/transactions';
import { FilterTabs } from '../FilterTabs/FilterTabs';
import { TransactionsList } from '../TransactionsList/TransactionsList';
import { TransactionCardSkeleton } from '../TransactionCard/TransactionCardSkeleton';
import { TransactionDetails } from '../TransactionDetails/TransactionDetails';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import { ErrorBoundary } from './ErrorBoundary';
import { getPaginationWindow } from './pagination';
import styles from './BalanceOverview.module.css';

type BalanceOverviewProps = {
  supplierId: number;
};

const SKELETON_DELAY_MS = 500;

export function BalanceOverview({ supplierId }: BalanceOverviewProps) {
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [page, setPage] = useState(0);
  const [resultCount, setResultCount] = useState<TransactionResultCount>(10);
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);
  const [showSlowFetching, setShowSlowFetching] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);

  const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } = useTransactions(
    supplierId,
    filter,
    page,
    resultCount,
  );

  // Never coerce missing data into an empty list: "no data" is not "no transactions".
  const transactions = data?.transactions;
  const isBusy = isLoading || isFetching;
  const isFetchingUncached = isFetching && !isLoading && isPlaceholderData && !isError;

  // Only show skeletons for slow, uncached background fetches: cached data
  // stays on screen while it revalidates. Initial loading shows skeletons
  // immediately.
  useEffect(() => {
    if (!isFetchingUncached) {
      setShowSlowFetching(false);
      return;
    }
    const timeout = setTimeout(() => setShowSlowFetching(true), SKELETON_DELAY_MS);
    return () => {
      clearTimeout(timeout);
      setShowSlowFetching(false);
    };
  }, [isFetchingUncached]);

  const showSkeleton = !isError && (isLoading || showSlowFetching);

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

  const handleFilterChange = useCallback((nextFilter: TransactionFilter) => {
    setFilter(nextFilter);
    setPage(0);
  }, []);

  const handleResultCountChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const value = event.target.value;
      const nextCount: TransactionResultCount = value === '20' ? 20 : value === 'all' ? 'all' : 10;
      setResultCount(nextCount);
      setPage(0);
    },
    [],
  );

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

  // Clamp a stale page (for example after a filter removed pages) to the last
  // available page instead of requesting an out-of-range page.
  useEffect(() => {
    if (data && totalPages > 0 && page >= totalPages) {
      setPage(totalPages - 1);
    }
  }, [data, page, totalPages]);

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

  const paginationWindow = useMemo(
    () => getPaginationWindow(page, totalPages),
    [page, totalPages],
  );

  return (
    <>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.heading}>Balance Overview</h1>
          <ThemeToggle />
        </div>

        <FilterTabs activeFilter={filter} onFilterChange={handleFilterChange} />

        <div className={styles.resultCount}>
          <label className={styles.resultCountLabel} htmlFor="transaction-result-count">
            Number of results
          </label>
          <select
            id="transaction-result-count"
            className={styles.resultCountSelect}
            value={String(resultCount)}
            onChange={handleResultCountChange}
            aria-label="Number of results"
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="all">all</option>
          </select>
        </div>

        <div
          ref={resultsRef}
          className={styles.results}
          role="region"
          aria-label="Transaction results"
          aria-busy={isFetching}
          tabIndex={-1}
        >
          <ErrorBoundary onRetry={handleRetry}>
            {showSkeleton && <TransactionCardSkeleton count={3} />}

            {!isBusy && isError && (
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

            {!showSkeleton && !isError && transactions?.length === 0 && (
              <div className={styles.state}>No transactions found.</div>
            )}

            {!showSkeleton && !isError && transactions && transactions.length > 0 && (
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
              aria-disabled={isPrevDisabled}
            >
              &lsaquo;
            </button>
            {paginationWindow.map((item, index) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${index}`}
                  className={styles.paginationEllipsis}
                  aria-hidden="true"
                >
                  &hellip;
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`${styles.pageButton} ${
                    item === page ? styles.activePage : ''
                  }`}
                  onClick={() => goToPage(item)}
                  aria-disabled={item === page}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Go to page ${item + 1}`}
                >
                  {item + 1}
                </button>
              ),
            )}
            <button
              type="button"
              className={styles.pageButton}
              onClick={goToNextPage}
              disabled={isNextDisabled}
              aria-label="Next page"
              aria-disabled={isNextDisabled}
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
