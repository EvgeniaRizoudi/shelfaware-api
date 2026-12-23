const TOLERANCE = 0.000001;

export type BatchStock = {
  batchId: number | null;
  expiresOn: Date | null;
  quantity: number;
};

// stock without a date is the oldest, then the first to expire
export function byExpiry(a: BatchStock, b: BatchStock) {
  return (a.expiresOn?.getTime() ?? 0) - (b.expiresOn?.getTime() ?? 0);
}

// a batch picked by the cook (scanned expiry date) goes first, then FEFO
export function takeFromBatches(
  batches: BatchStock[],
  wanted: number,
  pickedExpiry?: Date,
) {
  const parts: { batchId: number | null; quantity: number }[] = [];
  let left = wanted;
  const isPicked = (batch: BatchStock) =>
    pickedExpiry !== undefined &&
    batch.expiresOn?.getTime() === pickedExpiry.getTime();
  const ordered = [...batches].sort(
    (a, b) => Number(isPicked(b)) - Number(isPicked(a)) || byExpiry(a, b),
  );
  for (const batch of ordered) {
    if (left <= TOLERANCE) break;
    const quantity = Math.min(batch.quantity, left);
    if (quantity <= TOLERANCE) continue;
    parts.push({ batchId: batch.batchId, quantity });
    batch.quantity -= quantity;
    left -= quantity;
  }
  // rounding leftovers stay with the last batch used
  if (left > TOLERANCE) {
    if (parts.length) parts[parts.length - 1].quantity += left;
    else parts.push({ batchId: null, quantity: left });
  }
  return parts;
}
