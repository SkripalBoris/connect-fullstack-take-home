import { describe, expect, it } from 'vitest';
import {
  getStatusClass,
  getStatusLabel,
  getTransactionDisplay,
} from '../transactionCardUtils';

describe('getTransactionDisplay', () => {
  it('maps ORDER transactions to an appointment display', () => {
    expect(getTransactionDisplay('ORDER', 'COMPLETED')).toEqual({
      icon: '\uD83D\uDC87',
      label: 'Appointment',
    });
  });

  it('maps PAYOUT transactions to a payout display', () => {
    expect(getTransactionDisplay('PAYOUT', 'COMPLETED')).toEqual({
      icon: '\u2713',
      label: 'Payout',
    });
  });

  it('maps PAYIN transactions to a paid invoice display', () => {
    expect(getTransactionDisplay('PAYIN', 'PAID')).toEqual({
      icon: '\uD83D\uDCCB',
      label: 'Paid invoice',
    });
  });

  it('maps OTHER transactions to an other display', () => {
    expect(getTransactionDisplay('OTHER', 'RECEIVED')).toEqual({
      icon: '\u2022',
      label: 'Other',
    });
  });

  it('prefers the cancelled display over the transaction type display', () => {
    expect(getTransactionDisplay('ORDER', 'CANCELLED')).toEqual({
      icon: '\u2715',
      label: 'Cancellation',
    });
  });

  it('prefers the refunded display over the transaction type display', () => {
    expect(getTransactionDisplay('ORDER', 'REFUNDED')).toEqual({
      icon: '\u21A9',
      label: 'Refund',
    });
  });
});

describe('getStatusLabel', () => {
  it('returns a human readable label for every status', () => {
    expect(getStatusLabel('COMPLETED')).toBe('Completed');
    expect(getStatusLabel('CANCELLED')).toBe('Cancelled');
    expect(getStatusLabel('FAILED')).toBe('Failed');
    expect(getStatusLabel('PAID')).toBe('Paid');
    expect(getStatusLabel('RECEIVED')).toBe('Received');
    expect(getStatusLabel('REFUNDED')).toBe('Refunded');
    expect(getStatusLabel('REVERSED')).toBe('Reversed');
  });
});

describe('getStatusClass', () => {
  it('returns a css class name for every status', () => {
    expect(getStatusClass('COMPLETED')).toBe('completed');
    expect(getStatusClass('CANCELLED')).toBe('cancelled');
    expect(getStatusClass('FAILED')).toBe('failed');
    expect(getStatusClass('PAID')).toBe('paid');
    expect(getStatusClass('RECEIVED')).toBe('received');
    expect(getStatusClass('REFUNDED')).toBe('refunded');
    expect(getStatusClass('REVERSED')).toBe('reversed');
  });
});
