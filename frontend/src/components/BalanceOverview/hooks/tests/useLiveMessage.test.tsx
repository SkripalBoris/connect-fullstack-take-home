import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LiveMessageInput } from '../../utils/getLiveMessage';
import { useLiveMessage } from '../useLiveMessage';

function input(overrides: Partial<LiveMessageInput> = {}): LiveMessageInput {
  return {
    isLoading: false,
    isError: false,
    hasData: true,
    isFetching: false,
    totalElements: 0,
    totalPages: 0,
    currentPage: 0,
    pageSize: 10,
    visibleCount: 0,
    ...overrides,
  };
}

describe('useLiveMessage', () => {
  it('returns the live message for the current state', () => {
    const { result } = renderHook(() => useLiveMessage(input({ isLoading: true })));

    expect(result.current).toBe('Loading transactions.');
  });

  it('returns the current page announcement', () => {
    const { result } = renderHook(() =>
      useLiveMessage(
        input({ totalElements: 25, totalPages: 3, currentPage: 0, visibleCount: 10, pageSize: 10 }),
      ),
    );

    expect(result.current).toBe('Page 1 of 3. Showing 1 to 10 of 25 transactions.');
  });

  it('recomputes when an input changes', () => {
    const { result, rerender } = renderHook((props: LiveMessageInput) => useLiveMessage(props), {
      initialProps: input({ totalElements: 25, totalPages: 3, currentPage: 0, visibleCount: 10 }),
    });

    expect(result.current).toContain('Page 1 of 3.');

    rerender(input({ totalElements: 25, totalPages: 3, currentPage: 1, visibleCount: 10 }));

    expect(result.current).toContain('Page 2 of 3.');
  });

  it('memoizes the message across re-renders with unchanged inputs', () => {
    const { result, rerender } = renderHook((props: LiveMessageInput) => useLiveMessage(props), {
      initialProps: input({ totalElements: 25, totalPages: 3, currentPage: 0, visibleCount: 10 }),
    });

    const first = result.current;

    // Re-render with a fresh object holding identical values.
    rerender(input({ totalElements: 25, totalPages: 3, currentPage: 0, visibleCount: 10 }));

    expect(result.current).toBe(first);
  });
});
