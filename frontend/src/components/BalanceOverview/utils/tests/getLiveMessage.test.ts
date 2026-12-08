import { describe, expect, it } from 'vitest';
import { getLiveMessage, type LiveMessageInput } from '../getLiveMessage';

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

describe('getLiveMessage', () => {
  it('announces loading while the first request is in flight', () => {
    expect(getLiveMessage(input({ isLoading: true, hasData: false, isFetching: true }))).toBe(
      'Loading transactions.',
    );
  });

  it('announces failure when the request has failed', () => {
    expect(getLiveMessage(input({ isError: true, hasData: false }))).toBe('Failed to load transactions.');
  });

  it('announces failure over updating when a request failed', () => {
    expect(getLiveMessage(input({ isError: true, isFetching: true }))).toBe('Failed to load transactions.');
  });

  it('announces loading when no data has resolved yet', () => {
    expect(getLiveMessage(input({ hasData: false }))).toBe('Loading transactions.');
  });

  it('announces updating while a background request is in flight', () => {
    expect(
      getLiveMessage(
        input({ isFetching: true, totalElements: 25, totalPages: 3, visibleCount: 10 }),
      ),
    ).toBe('Updating transactions.');
  });

  it('announces an empty result set', () => {
    expect(getLiveMessage(input({ totalElements: 0, totalPages: 0 }))).toBe('No transactions found.');
  });

  it('announces a full first page', () => {
    expect(
      getLiveMessage(
        input({ totalElements: 25, totalPages: 3, currentPage: 0, pageSize: 10, visibleCount: 10 }),
      ),
    ).toBe('Page 1 of 3. Showing 1 to 10 of 25 transactions.');
  });

  it('announces a partial first page', () => {
    expect(
      getLiveMessage(
        input({ totalElements: 2, totalPages: 1, currentPage: 0, pageSize: 10, visibleCount: 2 }),
      ),
    ).toBe('Page 1 of 1. Showing 1 to 2 of 2 transactions.');
  });

  it('announces the current page window on a middle page', () => {
    expect(
      getLiveMessage(
        input({ totalElements: 25, totalPages: 3, currentPage: 1, pageSize: 10, visibleCount: 10 }),
      ),
    ).toBe('Page 2 of 3. Showing 11 to 20 of 25 transactions.');
  });

  it('announces a partial last page', () => {
    expect(
      getLiveMessage(
        input({ totalElements: 25, totalPages: 3, currentPage: 2, pageSize: 10, visibleCount: 5 }),
      ),
    ).toBe('Page 3 of 3. Showing 21 to 25 of 25 transactions.');
  });

  it('announces a full result set on a single page', () => {
    expect(
      getLiveMessage(
        input({ totalElements: 10, totalPages: 1, currentPage: 0, pageSize: 10, visibleCount: 10 }),
      ),
    ).toBe('Page 1 of 1. Showing 1 to 10 of 10 transactions.');
  });
});
