export type LiveMessageInput = {
  isLoading: boolean;
  isError: boolean;
  hasData: boolean;
  isFetching: boolean;
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  visibleCount: number;
};

/**
 * Screen-reader announcement for the current transactions state.
 * Messages are polite and announced atomically; see `useLiveMessage`.
 */
export function getLiveMessage({
  isLoading,
  isError,
  hasData,
  isFetching,
  totalElements,
  totalPages,
  currentPage,
  pageSize,
  visibleCount,
}: LiveMessageInput): string {
  if (isLoading) return 'Loading transactions.';
  if (isError) return 'Failed to load transactions.';
  if (!hasData) return 'Loading transactions.';
  if (isFetching) return 'Updating transactions.';
  if (totalElements === 0) return 'No transactions found.';

  const from = visibleCount > 0 ? currentPage * pageSize + 1 : 1;
  const to = currentPage * pageSize + visibleCount;
  return `Page ${currentPage + 1} of ${totalPages}. Showing ${from} to ${to} of ${totalElements} transactions.`;
}
