import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TransactionFilters } from '../../../types/transaction';
import { TransactionFiltersDrawer } from '../TransactionFiltersDrawer';

const emptyFilters: TransactionFilters = {
  statuses: [],
  customerTypes: [],
};

describe('TransactionFiltersDrawer', () => {
  it('defaults both dropdowns to empty values representing All', async () => {
    const user = userEvent.setup();
    render(<TransactionFiltersDrawer filters={emptyFilters} onApply={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Filters' }));

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('');
    expect(screen.getByText('All statuses')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Customer type' })).toHaveValue('');
    expect(screen.getByText('All customer types')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    for (const status of ['Completed', 'Cancelled', 'Failed', 'Paid', 'Received', 'Refunded', 'Reversed']) {
      expect(screen.getByRole('option', { name: status })).toBeInTheDocument();
    }

    await user.click(screen.getByRole('combobox', { name: 'Customer type' }));
    expect(screen.getByRole('option', { name: 'New Customers' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Current Customers' })).toBeInTheDocument();
  });

  it('applies multiple selections from both dropdowns', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<TransactionFiltersDrawer filters={emptyFilters} onApply={onApply} />);

    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Completed' }));
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Failed' }));

    await user.click(screen.getByRole('combobox', { name: 'Customer type' }));
    await user.click(screen.getByRole('option', { name: 'New Customers' }));
    await user.click(screen.getByRole('combobox', { name: 'Customer type' }));
    await user.click(screen.getByRole('option', { name: 'Current Customers' }));
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(onApply).toHaveBeenCalledWith({
      statuses: ['COMPLETED', 'FAILED'],
      customerTypes: ['NEW', 'CURRENT'],
    });
  });

  it('shows the active-filter indicator when selections are applied', async () => {
    const user = userEvent.setup();
    render(
      <TransactionFiltersDrawer
        filters={{ statuses: ['COMPLETED'], customerTypes: [] }}
        onApply={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Filters (active)' });
    expect(trigger.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
  });

  it('resets selections to empty All values and closes on Escape with focus restored', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<TransactionFiltersDrawer filters={emptyFilters} onApply={onApply} />);
    const trigger = screen.getByRole('button', { name: 'Filters' });

    await user.click(trigger);
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Failed' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(onApply).toHaveBeenLastCalledWith(emptyFilters);

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});