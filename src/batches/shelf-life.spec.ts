import { describe, expect, it } from 'vitest';
import { shelfLifeDays } from './shelf-life.js';

describe('shelfLifeDays', () => {
  it.each([
    ['Fresh fish', 'Whole & fillets', 2],
    ['Frozen fish', 'Whole & fillets', 180],
    ['Fresh vegetables', 'Roots & bulbs', 21],
    ['Spirits - gin', 'Standard & premium', 730],
    ['Pasta & noodles', 'Dry pasta', 365],
  ])('%s / %s', (category, subcategory, days) => {
    expect(shelfLifeDays({ category, subcategory })).toBe(days);
  });
});
