import { describe, expect, it } from 'vitest';
import { parseAmountInput } from './amountInput.js';

const amountOf = (value) => parseAmountInput(value).amount;

describe('parseAmountInput', () => {
  it.each([
    ['1000', '1000'], ['1.25', '1.25'], ['.5', '.5'], ['', ''], ['0', '0'],
  ])('keeps a plain amount %s as %s', (value, expected) => {
    expect(amountOf(value)).toBe(expected);
  });

  it.each([
    ['1 000', '1000'], [' 250 ', '250'], ['1\u00a0000.5', '1000.5'], ['1\u202f000', '1000'], ['1\u2009000', '1000'],
    ['1_000', '1000'], ["1'000", '1000'], ['1\u2019000.25', '1000.25'], ['12 345 678.9', '12345678.9'],
  ])('drops spaces and grouping marks: %s -> %s', (value, expected) => {
    expect(amountOf(value)).toBe(expected);
  });

  it.each([
    ['1,234.56', '1234.56'], ['131,239.8999', '131239.8999'], ['1,000,000', '1000000'], ['1,000,000.5', '1000000.5'],
    ['1.234,56', '1234.56'], ['1.000.000', '1000000'], ['1.000.000,25', '1000000.25'], ['1 234,56', '1234.56'],
  ])('reads thousands separators: %s -> %s', (value, expected) => {
    expect(amountOf(value)).toBe(expected);
  });

  it.each([
    ['1,5', '1.5'], ['0,25', '0.25'], ['12,3456', '12.3456'], [',5', '.5'], ['1,', '1.'], ['0,500', '0.500'], ['1234,567', '1234.567'],
  ])('reads a single decimal comma: %s -> %s', (value, expected) => {
    expect(amountOf(value)).toBe(expected);
  });

  it.each([['1,000', '1000', '1.000'], ['12,500', '12500', '12.500'], ['999,999', '999999', '999.999']])(
    'refuses to guess %s', (value, thousands, decimal) => {
      expect(parseAmountInput(value)).toEqual({ amount: '', ambiguous: true, thousands, decimal });
    },
  );

  it.each([['1,23.45'], ['1,2,3'], ['1.2.3'], ['1,234.5.6'], ['1.23,4,5'], ['abc'], ['1e3'], ['-5']])(
    'leaves malformed input %s for validation to reject', (value) => {
      const result = parseAmountInput(value);
      expect(result.ambiguous).toBe(false);
      expect(result.amount).not.toMatch(/^(?:\d+\.?\d*|\.\d+)$/);
    },
  );
});
