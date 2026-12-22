import { Prisma } from '../generated/prisma/client.js';
import { BatchStock } from './fefo.js';
import { shelfLifeDays } from './shelf-life.js';

type Client = Prisma.TransactionClient;

export function defaultExpiry(days: number, from = new Date()) {
  return new Date(
    Date.UTC(from.getFullYear(), from.getMonth(), from.getDate() + days),
  );
}

// null when the product does not expire
export async function receivingBatch(
  tx: Client,
  itemVariantId: number,
  expiresOn?: string,
) {
  const { item } = await tx.itemVariant.findUniqueOrThrow({
    where: { id: itemVariantId },
    select: {
      item: {
        select: {
          hasExpiryTracking: true,
          category: { select: { nameEn: true } },
          subcategory: { select: { nameEn: true } },
        },
      },
    },
  });
  if (!item.hasExpiryTracking) return null;

  const date = expiresOn
    ? new Date(expiresOn)
    : defaultExpiry(
        shelfLifeDays({
          category: item.category.nameEn,
          subcategory: item.subcategory.nameEn,
        }),
      );
  const batch = await tx.batch.upsert({
    where: { itemVariantId_expiresOn: { itemVariantId, expiresOn: date } },
    create: { itemVariantId, expiresOn: date },
    update: {},
  });
  return batch.id;
}

// keyed by "variantId placeId"
export async function findBatchStock(
  tx: Client,
  where: Prisma.StockMovementWhereInput,
) {
  const totals = await tx.stockMovement.groupBy({
    by: ['itemVariantId', 'placeId', 'batchId'],
    where,
    _sum: { quantity: true },
  });
  const batches = await tx.batch.findMany({
    where: { id: { in: totals.flatMap((total) => total.batchId ?? []) } },
  });
  const expiry = new Map(batches.map((batch) => [batch.id, batch.expiresOn]));

  const stock = new Map<string, BatchStock[]>();
  for (const total of totals) {
    const key = `${total.itemVariantId} ${total.placeId}`;
    const list = stock.get(key) ?? [];
    list.push({
      batchId: total.batchId,
      expiresOn: total.batchId ? expiry.get(total.batchId)! : null,
      quantity: Number(total._sum.quantity),
    });
    stock.set(key, list);
  }
  return stock;
}
