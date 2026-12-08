import { describe, expect, it } from 'vitest';
import { formatPaymentMethod } from '../formatPaymentMethod';

describe('formatPaymentMethod', () => {
  it('title-cases a lowercase payment method', () => {
    expect(formatPaymentMethod('stripe')).toBe('Stripe');
  });

  it('title-cases a lowercase multi-letter payment method', () => {
    expect(formatPaymentMethod('amex')).toBe('Amex');
  });

  it('keeps an already title-cased payment method unchanged', () => {
    expect(formatPaymentMethod('Visa')).toBe('Visa');
  });

  it('splits snake_case into spaced title case', () => {
    expect(formatPaymentMethod('bank_transfer')).toBe('Bank Transfer');
  });

  it('splits multi-word snake_case into spaced title case', () => {
    expect(formatPaymentMethod('my_card')).toBe('My Card');
  });

  it('uppercases the first character of camelCase input', () => {
    expect(formatPaymentMethod('bankTransfer')).toBe('BankTransfer');
  });
});
