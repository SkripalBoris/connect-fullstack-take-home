import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DetailRow } from '../DetailRow';

describe('DetailRow', () => {
  it('renders the label and value', () => {
    render(<DetailRow label="Reference" value="REF-9" />);

    expect(screen.getByText('Reference')).toBeTruthy();
    expect(screen.getByText('REF-9')).toBeTruthy();
  });

  it('keeps the full value in the title attribute', () => {
    const longValue = `REF-${'9'.repeat(120)}`;

    render(<DetailRow label="Reference" value={longValue} />);

    expect(screen.getByText(longValue).getAttribute('title')).toBe(longValue);
  });

  it('renders the value inside a <time> element when dateTime and value are provided', () => {
    render(<DetailRow label="Date" value="2026-12-06" dateTime="2026-12-06" />);

    const time = screen.getByText('2026-12-06');
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('datetime')).toBe('2026-12-06');
  });

  it('renders a plain value element when no dateTime is provided', () => {
    render(<DetailRow label="Description" value="Test transaction" />);

    expect(screen.getByText('Test transaction').tagName).toBe('SPAN');
  });

  it('does not render a <time> element when the value is empty even if dateTime is set', () => {
    render(<DetailRow label="Date" value="" dateTime="2026-12-06" />);

    expect(screen.queryByText('2026-12-06')).toBeNull();
  });
});
