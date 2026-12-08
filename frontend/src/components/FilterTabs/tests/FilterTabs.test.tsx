import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterTabs } from '../FilterTabs';

describe('FilterTabs', () => {
  it('renders all filter labels', () => {
    render(<FilterTabs activeFilter="all" onFilterChange={() => {}} />);

    expect(screen.getByText('All')).toBeTruthy();
    expect(screen.getByText('Sales')).toBeTruthy();
    expect(screen.getByText('Balance Payments')).toBeTruthy();
    expect(screen.getByText('Payouts')).toBeTruthy();
    expect(screen.getByText('Other')).toBeTruthy();
  });

  it('renders native buttons with aria-pressed reflecting the active filter', () => {
    render(<FilterTabs activeFilter="payouts" onFilterChange={() => {}} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Payouts' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('invokes onFilterChange with the clicked filter value', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();

    render(<FilterTabs activeFilter="all" onFilterChange={onFilterChange} />);

    await user.click(screen.getByRole('button', { name: 'Payouts' }));

    expect(onFilterChange).toHaveBeenCalledTimes(1);
    expect(onFilterChange).toHaveBeenCalledWith('payouts');
  });

  it('activates a filter with the keyboard', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();

    render(<FilterTabs activeFilter="all" onFilterChange={onFilterChange} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'All' })).toBe(document.activeElement);

    await user.tab();
    await user.keyboard('{Enter}');

    expect(onFilterChange).toHaveBeenCalledWith('sales');
  });
});
