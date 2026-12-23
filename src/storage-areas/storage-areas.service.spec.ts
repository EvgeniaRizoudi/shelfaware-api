import { NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { StorageAreasService } from './storage-areas.service.js';

const variant = (id: number, reorderPoint: number | null) => ({
  id,
  code: `V${id}`,
  packageQuantity: 5,
  reorderPoint,
  barcodes: [] as { code: string; amount: Prisma.Decimal }[],
  purchaseUnit: { nameEn: 'Crate', nameEl: 'Τελάρο' },
  unit: { code: 'kg' },
  item: { nameEn: 'a', nameEl: 'a', category: { nameEn: 'c', nameEl: 'c' } },
});

describe('StorageAreasService', () => {
  const prisma = {
    storageLocation: { findUnique: vi.fn() },
    stockMovement: { groupBy: vi.fn() },
    itemVariant: { findMany: vi.fn() },
    batch: { findMany: vi.fn().mockResolvedValue([]) },
  };
  const service = new StorageAreasService(prisma as unknown as PrismaService);

  it('asks only for variants with stock and marks the low ones', async () => {
    prisma.storageLocation.findUnique.mockResolvedValue({ id: 1 });
    prisma.stockMovement.groupBy.mockResolvedValue([
      { itemVariantId: 1, _sum: { quantity: 3 } },
      { itemVariantId: 2, _sum: { quantity: 20 } },
      { itemVariantId: 3, _sum: { quantity: 0 } },
    ]);
    prisma.itemVariant.findMany.mockResolvedValue([
      variant(1, 5),
      variant(2, 5),
    ]);

    const result = await service.findItems('VEG');

    expect(prisma.itemVariant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: { in: [1, 2] } }),
      }),
    );
    expect(result.map((i) => [i.available, i.isLow])).toEqual([
      [3, true],
      [20, false],
    ]);
  });

  it('gives the barcode of a whole pack', async () => {
    prisma.storageLocation.findUnique.mockResolvedValue({ id: 1 });
    prisma.stockMovement.groupBy.mockResolvedValue([
      { itemVariantId: 1, _sum: { quantity: 3 } },
    ]);
    prisma.itemVariant.findMany.mockResolvedValue([
      {
        ...variant(1, null),
        barcodes: [
          { code: 'one', amount: new Prisma.Decimal(1) },
          { code: 'pack', amount: new Prisma.Decimal(5) },
        ],
      },
    ]);

    const [item] = await service.findItems('VEG');

    expect(item.packBarcode).toBe('pack');
  });

  it('answers 404 for an unknown area', async () => {
    prisma.storageLocation.findUnique.mockResolvedValue(null);
    await expect(service.findItems('NOPE')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
