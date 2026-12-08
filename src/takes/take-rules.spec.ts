import { fitToStock, toPackages } from './take-rules.js';

describe('take rules', () => {
  it('turns an amount into a share of a package', () => {
    expect(toPackages(2.5, 'unit', 5, null)).toBe(0.5);
    expect(toPackages(5, 'pieces', 5, 0.1)).toBeCloseTo(0.1);
    expect(toPackages(1, 'pieces', 5, null)).toBeNull();
    expect(toPackages(1.5, 'pieces', 5, 0.1)).toBeNull();
  });

  it('does not allow more than the stock', () => {
    expect(fitToStock(3, 2)).toBeNull();
    expect(fitToStock(1.9999, 2)).toBe(2);
    expect(fitToStock(1, 2)).toBe(1);
  });
});
