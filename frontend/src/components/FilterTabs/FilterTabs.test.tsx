import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterTabs } from './FilterTabs';

describe('FilterTabs', () => {
  it('renders all filter labels', () => {
    render(<FilterTabs activeFilter="all" onFilterChange={() => {}} />);

    expect(screen.getByText('All')).toBeTruthy();
    expect(screen.getByText('Sales')).toBeTruthy();
    expect(screen.getByText('Balance Payments')).toBeTruthy();
    expect(screen.getByText('Payouts')).toBeTruthy();
    expect(screen.getByText('Other')).toBeTruthy();
  });

  it('invokes onFilterChange with the clicked filter value', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();

    render(<FilterTabs activeFilter="all" onFilterChange={onFilterChange} />);

    await user.click(screen.getByText('Payouts'));

    expect(onFilterChange).toHaveBeenCalledTimes(1);
    expect(onFilterChange).toHaveBeenCalledWith('payouts');
  });
});
