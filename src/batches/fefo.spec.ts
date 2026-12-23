import { describe, expect, it } from 'vitest';
import { takeFromBatches } from './fefo.js';

const batch = (
  batchId: number | null,
  day: number | null,
  quantity: number,
) => ({
  batchId,
  expiresOn: day ? new Date(Date.UTC(2026, 11, day)) : null,
  quantity,
});

describe('takeFromBatches', () => {
  it('splits across three batches, first to expire first', () => {
    const batches = [batch(1, 20, 4), batch(2, 10, 2), batch(3, 15, 3)];
    expect(takeFromBatches(batches, 6)).toEqual([
      { batchId: 2, quantity: 2 },
      { batchId: 3, quantity: 3 },
      { batchId: 1, quantity: 1 },
    ]);
  });

  it('uses undated stock before dated stock', () => {
    const batches = [batch(1, 10, 5), batch(null, null, 1)];
    expect(takeFromBatches(batches, 2)).toEqual([
      { batchId: null, quantity: 1 },
      { batchId: 1, quantity: 1 },
    ]);
  });

  it('takes from the picked batch first, then the first to expire', () => {
    const batches = [batch(1, 10, 2), batch(2, 15, 3), batch(3, 20, 4)];
    expect(
      takeFromBatches(batches, 4, new Date(Date.UTC(2026, 11, 20))),
    ).toEqual([{ batchId: 3, quantity: 4 }]);
    const more = [batch(1, 10, 2), batch(2, 15, 3), batch(3, 20, 1)];
    expect(takeFromBatches(more, 4, new Date(Date.UTC(2026, 11, 20)))).toEqual([
      { batchId: 3, quantity: 1 },
      { batchId: 1, quantity: 2 },
      { batchId: 2, quantity: 1 },
    ]);
  });

  it('falls back to first to expire when the picked date has no stock', () => {
    const batches = [batch(1, 10, 2), batch(2, 15, 3)];
    expect(
      takeFromBatches(batches, 1, new Date(Date.UTC(2026, 11, 28))),
    ).toEqual([{ batchId: 1, quantity: 1 }]);
  });
});
