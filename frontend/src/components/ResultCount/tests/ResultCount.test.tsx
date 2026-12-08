import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TransactionResultCount } from '../../../types/transaction';
import { ResultCount } from '../ResultCount';

function renderResultCount(
  value: TransactionResultCount = 10,
  onChange: (value: TransactionResultCount) => void = vi.fn(),
) {
  return { onChange, ...render(<ResultCount value={value} onChange={onChange} />) };
}

describe('ResultCount', () => {
  it('renders a Number of results selector with the supported options', () => {
    renderResultCount();

    const select = screen.getByLabelText('Number of results') as HTMLSelectElement;
    expect(screen.queryByText('Number of results')).not.toBeInTheDocument();
    expect(select.value).toBe('10');
    expect(screen.getByRole('option', { name: '10' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '20' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'all' })).toBeTruthy();
  });

  it('reflects the current value', () => {
    renderResultCount(20);

    expect((screen.getByLabelText('Number of results') as HTMLSelectElement).value).toBe('20');
  });

  it('reflects an all value', () => {
    renderResultCount('all');

    expect((screen.getByLabelText('Number of results') as HTMLSelectElement).value).toBe('all');
  });

  it('calls onChange with 10 when 10 is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderResultCount(20, onChange);

    await user.selectOptions(screen.getByLabelText('Number of results'), '10');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it('calls onChange with 20 when 20 is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderResultCount(10, onChange);

    await user.selectOptions(screen.getByLabelText('Number of results'), '20');

    expect(onChange).toHaveBeenCalledWith(20);
  });

  it('calls onChange with all when all is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderResultCount(10, onChange);

    await user.selectOptions(screen.getByLabelText('Number of results'), 'all');

    expect(onChange).toHaveBeenCalledWith('all');
  });

  it('is keyboard navigable and reports keyboard selections', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderResultCount(10, onChange);

    const select = screen.getByLabelText('Number of results');

    await user.tab();
    expect(select).toBe(document.activeElement);

    await user.selectOptions(select, '20');
    expect(onChange).toHaveBeenCalledWith(20);
  });

  it('does not call onChange when re-selecting the current value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderResultCount(10, onChange);

    await user.selectOptions(screen.getByLabelText('Number of results'), '10');

    expect(onChange).not.toHaveBeenCalled();
  });
});
