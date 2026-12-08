import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type TransactionEntry,
} from '../../types/transaction';
import { useTransactions } from '../../hooks/useTransactions';
import { useSharedTransactionView } from '../../hooks/useSharedTransactionView';
import { FilterTabs } from '../FilterTabs/FilterTabs';
import { TransactionsList } from '../TransactionsList/TransactionsList';
import { TransactionCardSkeleton } from '../TransactionCardSkeleton/TransactionCardSkeleton';
import { TransactionDetails } from '../TransactionDetails/TransactionDetails';
import { DateRangePicker } from '../DateRangePicker/DateRangePicker';
import { ErrorBoundary } from './ErrorBoundary';
import { Pagination } from '../Pagination/Pagination';
import { TransactionFiltersDrawer } from '../TransactionFiltersDrawer/TransactionFiltersDrawer';
import { useLiveMessage } from './hooks/useLiveMessage';
import styles from './BalanceOverview.module.css';

type BalanceOverviewProps = {
  supplierId: number;
};

const SKELETON_DELAY_MS = 500;

export function BalanceOverview({ supplierId }: BalanceOverviewProps) {
  const {
    filter,
    dateRange,
    filters,
    page,
    setFilter,
    setDateRange,
    setFilters,
    setPage,
  } = useSharedTransactionView();
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionEntry | null>(null);
  const [showSlowFetching, setShowSlowFetching] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);

  const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } = useTransactions(
    supplierId,
    filter,
    page,
    dateRange,
    filters,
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

  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const pageDataIsReady = !isPlaceholderData && data?.page === page;
    const requestFailed = isError && !isFetching;
    if (!pageDataIsReady && !requestFailed) return;

    pendingFocusRef.current = false;
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [data, isError, isFetching, isPlaceholderData, page]);

  const goToPage = useCallback((nextPage: number) => {
    pendingFocusRef.current = true;
    setPage(nextPage);
  }, [setPage]);

  const goToPreviousPage = useCallback(() => {
    pendingFocusRef.current = true;
    setPage(Math.max(0, page - 1));
  }, [page, setPage]);

  const goToNextPage = useCallback(() => {
    pendingFocusRef.current = true;
    setPage(page + 1);
  }, [page, setPage]);

  const handleTransactionClick = useCallback((tx: TransactionEntry) => {
    setSelectedTransaction(tx);
  }, []);

  const handleCloseDetails = useCallback(() => {
    setSelectedTransaction(null);
  }, []);

  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const totalPages = data ? data.totalPages : 0;
  const totalElements = data ? data.totalElements : 0;
  const pageSize = data?.size ?? 0;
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
  }, [data, page, totalPages, setPage]);

  const liveMessage = useLiveMessage({
    isLoading,
    isError,
    hasData: Boolean(data),
    isFetching,
    totalElements,
    totalPages,
    currentPage,
    pageSize,
    visibleCount,
  });

  return (
    <>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.heading}>Balance Overview</h1>
          <div className={styles.headerActions}>
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <TransactionFiltersDrawer filters={filters} onApply={setFilters} />
          </div>
        </div>

        <FilterTabs activeFilter={filter} onFilterChange={setFilter} />

        <div
          ref={resultsRef}
          className={styles.results}
          role="region"
          aria-label="Transaction results"
          aria-busy={isFetching}
          tabIndex={0}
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
          <div className={styles.paginationRow}>
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
              onPrevious={goToPreviousPage}
              onNext={goToNextPage}
              isPrevDisabled={isPrevDisabled}
              isNextDisabled={isNextDisabled}
            />
          </div>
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
