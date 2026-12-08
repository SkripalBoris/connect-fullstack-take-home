import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from '../Pagination';
import { MAX_VISIBLE_PAGES } from '../utils/pagination';

type PaginationProps = Parameters<typeof Pagination>[0];

function renderPagination(overrides: Partial<PaginationProps> = {}) {
  const props: PaginationProps = {
    page: 0,
    totalPages: 3,
    onPageChange: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    isPrevDisabled: false,
    isNextDisabled: false,
    ...overrides,
  };

  return { props, ...render(<Pagination {...props} />) };
}

function getButtonByName(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

describe('Pagination', () => {
  it('renders nothing when there is only one page', () => {
    renderPagination({ totalPages: 1 });

    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('renders nothing when there are no pages', () => {
    renderPagination({ totalPages: 0 });

    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('renders a labelled nav with previous, next and numbered pages', () => {
    renderPagination({ page: 1, totalPages: 3 });

    expect(screen.getByRole('navigation', { name: 'Transaction pages' })).toBeTruthy();
    expect(getButtonByName('Previous page')).toBeTruthy();
    expect(getButtonByName('Next page')).toBeTruthy();
    expect(getButtonByName('Go to page 1')).toBeTruthy();
    expect(getButtonByName('Go to page 2')).toBeTruthy();
    expect(getButtonByName('Go to page 3')).toBeTruthy();
  });

  it('marks the current page with aria-current and aria-disabled without disabling interaction', () => {
    renderPagination({ page: 1, totalPages: 3 });

    const currentPage = getButtonByName('Go to page 2');
    expect(currentPage.getAttribute('aria-current')).toBe('page');
    expect(currentPage.getAttribute('aria-disabled')).toBe('true');
    expect(currentPage.disabled).toBe(false);

    expect(getButtonByName('Go to page 1').getAttribute('aria-current')).toBeNull();
    expect(getButtonByName('Go to page 1').getAttribute('aria-disabled')).toBe('false');
  });

  it('numbers pages starting at 1 while onPageChange receives zero-based pages', async () => {
    const user = userEvent.setup();
    const { props } = renderPagination({ page: 0, totalPages: 3 });

    expect(getButtonByName('Go to page 1').textContent).toBe('1');
    expect(getButtonByName('Go to page 3').textContent).toBe('3');

    await user.click(getButtonByName('Go to page 3'));

    expect(props.onPageChange).toHaveBeenCalledTimes(1);
    expect(props.onPageChange).toHaveBeenCalledWith(2);
  });

  it('calls onPrevious and onNext', async () => {
    const user = userEvent.setup();
    const { props } = renderPagination({ page: 1, totalPages: 3 });

    await user.click(getButtonByName('Previous page'));
    expect(props.onPrevious).toHaveBeenCalledTimes(1);

    await user.click(getButtonByName('Next page'));
    expect(props.onNext).toHaveBeenCalledTimes(1);
  });

  it('reflects disabled previous and next states', async () => {
    const user = userEvent.setup();
    const { props } = renderPagination({ page: 0, totalPages: 3, isPrevDisabled: true });

    const previous = getButtonByName('Previous page');
    expect(previous.disabled).toBe(true);
    expect(previous.getAttribute('aria-disabled')).toBe('true');

    await user.click(previous);
    expect(props.onPrevious).not.toHaveBeenCalled();
  });

  it('disables next when requested', async () => {
    const user = userEvent.setup();
    const { props } = renderPagination({ page: 2, totalPages: 3, isNextDisabled: true });

    const next = getButtonByName('Next page');
    expect(next.disabled).toBe(true);
    expect(next.getAttribute('aria-disabled')).toBe('true');

    await user.click(next);
    expect(props.onNext).not.toHaveBeenCalled();
  });

  it('keeps first and last pages reachable with bounded ellipses for large result sets', () => {
    renderPagination({ page: 50, totalPages: 100 });

    expect(getButtonByName('Go to page 1')).toBeTruthy();
    expect(getButtonByName('Go to page 100')).toBeTruthy();

    const numberedPageButtons = screen
      .getAllByRole('button')
      .filter((button) => /^Go to page \d+$/.test(button.getAttribute('aria-label') ?? ''));
    expect(numberedPageButtons.length).toBeLessThanOrEqual(MAX_VISIBLE_PAGES + 2);
    expect(screen.queryByRole('button', { name: 'Go to page 6' })).toBeNull();

    const ellipses = document.querySelectorAll('span[aria-hidden="true"]');
    expect(ellipses.length).toBeGreaterThan(0);
    for (const ellipsis of Array.from(ellipses)) {
      expect(ellipsis.tagName).toBe('SPAN');
      expect(ellipsis.textContent).toBe('…');
    }
  });

  it('is keyboard navigable', async () => {
    const user = userEvent.setup();
    const { props } = renderPagination({ page: 0, totalPages: 3 });

    await user.tab(); // previous (disabled=false here)
    expect(getButtonByName('Previous page')).toBe(document.activeElement);

    await user.tab(); // current page button
    expect(getButtonByName('Go to page 1')).toBe(document.activeElement);

    await user.tab();
    expect(getButtonByName('Go to page 2')).toBe(document.activeElement);

    await user.keyboard('{Enter}');
    expect(props.onPageChange).toHaveBeenCalledWith(1);
  });
});
