import { describe, expect, it } from 'vitest';
import { getPaginationWindow, MAX_VISIBLE_PAGES } from '../pagination';

const numberedPages = (items: ReturnType<typeof getPaginationWindow>) =>
  items.filter((item): item is number => item !== 'ellipsis');

describe('getPaginationWindow', () => {
  it('returns no items when there are no pages', () => {
    expect(getPaginationWindow(0, 0)).toEqual([]);
    expect(getPaginationWindow(3, -1)).toEqual([]);
  });

  it('returns every page without ellipses when they fit in the window', () => {
    expect(getPaginationWindow(0, 1)).toEqual([0]);
    expect(getPaginationWindow(2, MAX_VISIBLE_PAGES)).toEqual([0, 1, 2, 3, 4]);
  });

  it('returns all pages when first, last and the window would leave only one-page gaps', () => {
    expect(getPaginationWindow(3, MAX_VISIBLE_PAGES + 2)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('centers the window on the current page in the middle of a large result set', () => {
    expect(getPaginationWindow(50, 100)).toEqual([
      0,
      'ellipsis',
      48,
      49,
      50,
      51,
      52,
      'ellipsis',
      99,
    ]);
  });

  it('avoids a leading ellipsis near the first page', () => {
    expect(getPaginationWindow(0, 100)).toEqual([0, 1, 2, 3, 4, 'ellipsis', 99]);
    expect(getPaginationWindow(3, 100)).toEqual([0, 1, 2, 3, 4, 'ellipsis', 99]);
  });

  it('avoids a trailing ellipsis near the last page', () => {
    expect(getPaginationWindow(99, 100)).toEqual([0, 'ellipsis', 95, 96, 97, 98, 99]);
    expect(getPaginationWindow(97, 100)).toEqual([0, 'ellipsis', 95, 96, 97, 98, 99]);
  });

  it('slides the window as the current page advances', () => {
    expect(getPaginationWindow(10, 100)).toEqual([
      0,
      'ellipsis',
      8,
      9,
      10,
      11,
      12,
      'ellipsis',
      99,
    ]);
    expect(getPaginationWindow(11, 100)).toEqual([
      0,
      'ellipsis',
      9,
      10,
      11,
      12,
      13,
      'ellipsis',
      99,
    ]);
  });

  it('clamps out-of-range current pages to the first or last page', () => {
    expect(getPaginationWindow(-5, 100)).toEqual([0, 1, 2, 3, 4, 'ellipsis', 99]);
    expect(getPaginationWindow(500, 100)).toEqual([0, 'ellipsis', 95, 96, 97, 98, 99]);
  });

  it('includes the first and last page exactly once', () => {
    for (const currentPage of [0, 1, 5, 50, 95, 99]) {
      const pages = numberedPages(getPaginationWindow(currentPage, 100));
      expect(pages[0]).toBe(0);
      expect(pages[pages.length - 1]).toBe(99);
      expect(new Set(pages).size).toBe(pages.length);
    }
  });

  it('never exceeds the maximum visible window plus first and last', () => {
    for (let totalPages = 1; totalPages <= 30; totalPages += 1) {
      for (let currentPage = 0; currentPage < totalPages; currentPage += 1) {
        const pages = numberedPages(getPaginationWindow(currentPage, totalPages));
        expect(pages.length).toBeLessThanOrEqual(MAX_VISIBLE_PAGES + 2);
      }
    }
  });

  it('honors a custom maximum visible page count', () => {
    expect(getPaginationWindow(5, 10, 3)).toEqual([0, 'ellipsis', 4, 5, 6, 'ellipsis', 9]);
  });
});
