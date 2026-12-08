export type PaginationItem = number | 'ellipsis';

export const MAX_VISIBLE_PAGES = 5;

function clampPage(page: number, totalPages: number): number {
  return Math.min(Math.max(page, 0), totalPages - 1);
}

export function getPaginationWindow(
  currentPage: number,
  totalPages: number,
  maxVisiblePages = MAX_VISIBLE_PAGES,
): PaginationItem[] {
  if (totalPages <= 0 || maxVisiblePages <= 0) return [];

  if (totalPages <= maxVisiblePages + 2) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }

  const current = clampPage(currentPage, totalPages);
  const halfWindow = Math.floor((maxVisiblePages - 1) / 2);

  let start: number;
  if (current <= maxVisiblePages - 1) {
    start = 0;
  } else if (current >= totalPages - maxVisiblePages) {
    start = totalPages - maxVisiblePages;
  } else {
    start = current - halfWindow;
  }

  const end = start + maxVisiblePages - 1;
  const items: PaginationItem[] = [0];

  if (start > 1) items.push('ellipsis');
  for (let page = Math.max(1, start); page <= Math.min(totalPages - 2, end); page += 1) {
    items.push(page);
  }
  if (end < totalPages - 2) items.push('ellipsis');
  items.push(totalPages - 1);

  return items;
}
