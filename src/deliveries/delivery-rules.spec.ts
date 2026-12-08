import { describe, expect, it } from 'vitest';
import { nextCode, packagesByVariant } from './delivery-rules.js';

describe('packagesByVariant', () => {
  it('adds up barcodes of the same product in packages', () => {
    const totals = packagesByVariant([
      { itemVariantId: 1, amount: 10, count: 5, packageQuantity: 5 },
      { itemVariantId: 1, amount: 1, count: 1, packageQuantity: 5 },
      { itemVariantId: 2, amount: 1.5, count: 2, packageQuantity: 1.5 },
    ]);
    expect(totals.get(1)).toBeCloseTo(10.2);
    expect(totals.get(2)).toBe(2);
  });
});

describe('nextCode', () => {
  it('keeps the width of the last code', () => {
    expect(nextCode('I', 'I02064')).toBe('I02065');
    expect(nextCode('B', 'B0009')).toBe('B0010');
  });
});
