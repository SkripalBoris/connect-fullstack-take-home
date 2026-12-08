import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DateRangePicker } from '../DateRangePicker';
import { EMPTY_DATE_RANGE, serializeLocalDate } from '../../../utils/dateRange';

describe('DateRangePicker', () => {
  it('starts empty and exposes a labelled, expandable calendar', async () => {
    const user = userEvent.setup();
    render(<DateRangePicker value={EMPTY_DATE_RANGE} onChange={vi.fn()} />);

    const trigger = screen.getByRole('button', { name: 'Date range: Pick a date range' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Date range' })).toBeInTheDocument();
    expect(screen.getByText('Select start and end dates. Press Escape to close.'))
      .toBeInTheDocument();
  });

  it('disables dates and month navigation after the local current date', async () => {
    const user = userEvent.setup();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    render(<DateRangePicker value={EMPTY_DATE_RANGE} onChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Date range: Pick a date range' }));

    const calendar = screen.getByRole('dialog', { name: 'Date range' });
    const todayCell = calendar.querySelector(`[data-day="${serializeLocalDate(today)}"]`);

    expect(todayCell?.querySelector('button')).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Go to the Next Month' }))
      .toHaveAttribute('aria-disabled', 'true');

    if (tomorrow.getMonth() === today.getMonth()) {
      const tomorrowCell = calendar.querySelector(`[data-day="${serializeLocalDate(tomorrow)}"]`);
      expect(tomorrowCell?.querySelector('button')).toBeDisabled();
    }
  });

  it('closes on Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<DateRangePicker value={EMPTY_DATE_RANGE} onChange={vi.fn()} />);

    const trigger = screen.getByRole('button', { name: 'Date range: Pick a date range' });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('clears selected endpoints and closes the calendar', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const range = { from: new Date(2026, 0, 4), to: new Date(2026, 0, 8) };
    render(<DateRangePicker value={range} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Date range:/ }));
    await user.click(screen.getByRole('button', { name: 'Clear date range' }));

    expect(onChange).toHaveBeenCalledWith(EMPTY_DATE_RANGE);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
