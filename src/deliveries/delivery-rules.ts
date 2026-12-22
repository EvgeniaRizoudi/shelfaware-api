export type DeliveredLine = {
  itemVariantId: number;
  amount: number;
  count: number;
  packageQuantity: number;
  expiresOn?: string;
};

// stock is counted in packages, a barcode holds an amount in the pack's unit
export function packagesByVariant(lines: DeliveredLine[]) {
  const totals = new Map<number, number>();
  for (const line of lines) {
    totals.set(
      line.itemVariantId,
      (totals.get(line.itemVariantId) ?? 0) + packages(line),
    );
  }
  return totals;
}

export function packagesByExpiry(lines: DeliveredLine[]) {
  const totals = new Map<
    string,
    { itemVariantId: number; expiresOn?: string; quantity: number }
  >();
  for (const line of lines) {
    const { itemVariantId, expiresOn } = line;
    const key = `${itemVariantId} ${expiresOn}`;
    const quantity = (totals.get(key)?.quantity ?? 0) + packages(line);
    totals.set(key, { itemVariantId, expiresOn, quantity });
  }
  return [...totals.values()];
}

function packages(line: DeliveredLine) {
  return (line.amount * line.count) / line.packageQuantity;
}

export function nextCode(prefix: string, last: string | undefined) {
  const width = last ? last.length - prefix.length : 5;
  const number = last ? Number(last.slice(prefix.length)) + 1 : 1;
  return prefix + String(number).padStart(width, '0');
}
