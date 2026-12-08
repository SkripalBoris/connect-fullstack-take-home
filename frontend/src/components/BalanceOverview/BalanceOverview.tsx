import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type TransactionEntry,
  type TransactionFilter,
  type TransactionFilters,
  type TransactionResultCount,
} from '../../types/transaction';
import { useTransactions } from '../../hooks/useTransactions';
import { TRANSACTIONS_PAGE_SIZE } from '../../api/transactions';
import { FilterTabs } from '../FilterTabs/FilterTabs';
import { TransactionsList } from '../TransactionsList/TransactionsList';
import { TransactionCardSkeleton } from '../TransactionCardSkeleton/TransactionCardSkeleton';
import { TransactionDetails } from '../TransactionDetails/TransactionDetails';
import { DateRangePicker } from '../DateRangePicker/DateRangePicker';
import { ErrorBoundary } from './ErrorBoundary';
import { Pagination } from '../Pagination/Pagination';
import { ResultCount } from '../ResultCount/ResultCount';
import { TransactionFiltersDrawer } from '../TransactionFiltersDrawer/TransactionFiltersDrawer';
import { useLiveMessage } from './hooks/useLiveMessage';
import { EMPTY_DATE_RANGE } from '../../utils/dateRange';
import type { DateRange } from 'react-day-picker';
import styles from './BalanceOverview.module.css';

type BalanceOverviewProps = {
  supplierId: number;
};

const SKELETON_DELAY_MS = 500;

export function BalanceOverview({ supplierId }: BalanceOverviewProps) {
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [dateRange, setDateRange] = useState<DateRange>(EMPTY_DATE_RANGE);
  const [filters, setFilters] = useState<TransactionFilters>({
    statuses: [],
    customerTypes: [],
  });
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

  const selectedTransaction = useMemo(
    () =>
      transactions && selectedTransactionId
        ? (transactions.find((tx) => tx.id === selectedTransactionId) ?? null)
        : null,
    [transactions, selectedTransactionId],
  );

  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const pageDataIsReady = !isPlaceholderData && data?.page === page;
    const requestFailed = isError && !isFetching;
    if (!pageDataIsReady && !requestFailed) return;

    pendingFocusRef.current = false;
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [data, isError, isFetching, isPlaceholderData, page]);

  const handleFilterChange = useCallback((nextFilter: TransactionFilter) => {
    setFilter(nextFilter);
    setPage(0);
  }, []);

  const handleResultCountChange = useCallback((nextCount: TransactionResultCount) => {
    setResultCount(nextCount);
    setPage(0);
  }, []);

  const handleDateRangeChange = useCallback((nextDateRange: DateRange) => {
    setDateRange(nextDateRange);
    setPage(0);
  }, []);

  const handleFiltersApply = useCallback((nextFilters: TransactionFilters) => {
    setFilters(nextFilters);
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

  // Clamp a stale page (for example after a filter removed pages) to the last
  // available page instead of requesting an out-of-range page.
  useEffect(() => {
    if (data && totalPages > 0 && page >= totalPages) {
      setPage(totalPages - 1);
    }
  }, [data, page, totalPages]);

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
            <DateRangePicker value={dateRange} onChange={handleDateRangeChange} />
            <TransactionFiltersDrawer filters={filters} onApply={handleFiltersApply} />
          </div>
        </div>

        <FilterTabs activeFilter={filter} onFilterChange={handleFilterChange} />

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

        <div className={styles.paginationRow}>
          {data && data.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
              onPrevious={goToPreviousPage}
              onNext={goToNextPage}
              isPrevDisabled={isPrevDisabled}
              isNextDisabled={isNextDisabled}
            />
          )}
          <ResultCount value={resultCount} onChange={handleResultCountChange} />
        </div>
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
