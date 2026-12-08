export type DeliveredLine = {
  itemVariantId: number;
  amount: number;
  count: number;
  packageQuantity: number;
};

// stock is counted in packages, a barcode holds an amount in the pack's unit
export function packagesByVariant(lines: DeliveredLine[]) {
  const totals = new Map<number, number>();
  for (const line of lines) {
    const packages = (line.amount * line.count) / line.packageQuantity;
    totals.set(
      line.itemVariantId,
      (totals.get(line.itemVariantId) ?? 0) + packages,
    );
  }
  return totals;
}

export function nextCode(prefix: string, last: string | undefined) {
  const width = last ? last.length - prefix.length : 5;
  const number = last ? Number(last.slice(prefix.length)) + 1 : 1;
  return prefix + String(number).padStart(width, '0');
}
