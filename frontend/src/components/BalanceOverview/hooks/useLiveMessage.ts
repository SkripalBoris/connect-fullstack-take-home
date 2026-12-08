import { useMemo } from 'react';
import { getLiveMessage, type LiveMessageInput } from '../utils/getLiveMessage';

/**
 * Memoized screen-reader announcement for the current transactions state.
 */
export function useLiveMessage(input: LiveMessageInput): string {
  const {
    isLoading,
    isError,
    hasData,
    isFetching,
    totalElements,
    totalPages,
    currentPage,
    pageSize,
    visibleCount,
  } = input;

  return useMemo(
    () =>
      getLiveMessage({
        isLoading,
        isError,
        hasData,
        isFetching,
        totalElements,
        totalPages,
        currentPage,
        pageSize,
        visibleCount,
      }),
    [
      isLoading,
      isError,
      hasData,
      isFetching,
      totalElements,
      totalPages,
      currentPage,
      pageSize,
      visibleCount,
    ],
  );
}
