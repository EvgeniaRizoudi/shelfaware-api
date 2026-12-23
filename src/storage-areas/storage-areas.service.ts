import { Injectable, NotFoundException } from '@nestjs/common';
import { defaultExpiry, findBatchStock } from '../batches/batches.js';
import { byExpiry } from '../batches/fefo.js';
import { PrismaService } from '../prisma.service.js';
import { StorageAreaDto } from './dto/storage-area.dto.js';
import { StorageAreaItemDto } from './dto/storage-area-item.dto.js';

const MIN_STOCK = 0.0001;

// typing a category name also finds its products
export function nameMatches(search: string) {
  const text = { contains: search, mode: 'insensitive' as const };
  return [
    { nameEn: text },
    { nameEl: text },
    { category: { OR: [{ nameEn: text }, { nameEl: text }] } },
    { subcategory: { OR: [{ nameEn: text }, { nameEl: text }] } },
  ];
}

@Injectable()
export class StorageAreasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<StorageAreaDto[]> {
    const [areas, stock] = await Promise.all([
      this.prisma.storageLocation.findMany({ orderBy: { id: 'asc' } }),
      this.findStock(),
    ]);
    const variants = await this.prisma.itemVariant.findMany({
      where: { id: { in: [...stock.keys()] } },
      select: { itemId: true, item: { select: { defaultStorageId: true } } },
    });

    return areas.map((area) => ({
      code: area.code,
      nameEn: area.nameEn,
      nameEl: area.nameEl,
      temperatureGuidance: area.temperatureGuidance,
      itemCount: new Set(
        variants
          .filter((variant) => variant.item.defaultStorageId === area.id)
          .map((variant) => variant.itemId),
      ).size,
    }));
  }

  async findItems(
    areaCode: string,
    search?: string,
    placeId: number | null = null,
  ): Promise<StorageAreaItemDto[]> {
    const area = await this.prisma.storageLocation.findUnique({
      where: { code: areaCode },
      select: { id: true },
    });
    if (!area) {
      throw new NotFoundException();
    }
    const stock = await this.findStock(placeId);
    const variants = await this.prisma.itemVariant.findMany({
      where: {
        id: { in: [...stock.keys()] },
        item: {
          defaultStorageId: area.id,
          ...(search && {
            OR: nameMatches(search),
          }),
        },
      },
      orderBy: [{ item: { nameEn: 'asc' } }, { code: 'asc' }],
      select: {
        id: true,
        code: true,
        packageQuantity: true,
        reorderPoint: true,
        barcodes: { select: { code: true, amount: true } },
        purchaseUnit: { select: { nameEn: true, nameEl: true } },
        unit: { select: { code: true } },
        item: {
          select: {
            nameEn: true,
            nameEl: true,
            pieceWeight: true,
            category: { select: { nameEn: true, nameEl: true } },
            subcategory: { select: { nameEn: true, nameEl: true } },
          },
        },
      },
    });

    const batches = await findBatchStock(this.prisma, {
      itemVariantId: { in: variants.map((variant) => variant.id) },
      placeId,
    });
    const today = defaultExpiry(0);

    return variants.map((variant) => {
      const available = stock.get(variant.id)!;
      return {
        code: variant.code,
        nameEn: variant.item.nameEn,
        nameEl: variant.item.nameEl,
        category: variant.item.category,
        subcategory: variant.item.subcategory,
        purchaseUnit: variant.purchaseUnit,
        packageQuantity: Number(variant.packageQuantity),
        packBarcode:
          variant.barcodes.find((barcode) =>
            barcode.amount.equals(variant.packageQuantity),
          )?.code ?? null,
        unit: variant.unit.code,
        pieceWeight:
          variant.unit.code === 'kg' && variant.item.pieceWeight
            ? Number(variant.item.pieceWeight)
            : null,
        available,
        // the limits belong to main storage
        isLow:
          placeId === null &&
          variant.reorderPoint !== null &&
          available <= variant.reorderPoint,
        batches: (batches.get(`${variant.id} ${placeId}`) ?? [])
          .filter((batch) => batch.quantity > MIN_STOCK)
          .sort(byExpiry)
          .map(({ expiresOn, quantity }) => ({
            expiresOn: expiresOn?.toISOString().slice(0, 10) ?? null,
            quantity,
            isExpired: expiresOn !== null && expiresOn < today,
          })),
      };
    });
  }

  async findStock(placeId: number | null = null) {
    const totals = await this.prisma.stockMovement.groupBy({
      by: ['itemVariantId'],
      where: { placeId },
      _sum: { quantity: true },
    });
    return new Map(
      totals
        .map(
          (total) =>
            [total.itemVariantId, Number(total._sum.quantity)] as const,
        )
        .filter(([, quantity]) => quantity > MIN_STOCK),
    );
  }
}
