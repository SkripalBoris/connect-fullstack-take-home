import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TransactionCardSkeleton } from '../TransactionCardSkeleton';

describe('TransactionCardSkeleton', () => {
  it('renders the requested number of skeleton cards', () => {
    render(<TransactionCardSkeleton count={3} />);

    expect(screen.getAllByTestId('transaction-skeleton')).toHaveLength(3);
  });

  it('is decorative and hidden from assistive technology', () => {
    const { container } = render(<TransactionCardSkeleton />);

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });
});
