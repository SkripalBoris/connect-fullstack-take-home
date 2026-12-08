import { useMemo } from 'react';
import { getLiveMessage, type LiveMessageInput } from '../utils/getLiveMessage';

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
