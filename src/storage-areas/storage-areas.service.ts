import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { StorageAreaDto } from './dto/storage-area.dto.js';
import { StorageAreaItemDto } from './dto/storage-area-item.dto.js';

const MIN_STOCK = 0.0001;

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
  ): Promise<StorageAreaItemDto[]> {
    const area = await this.prisma.storageLocation.findUnique({
      where: { code: areaCode },
      select: { id: true },
    });
    if (!area) {
      throw new NotFoundException();
    }
    const stock = await this.findStock();
    const variants = await this.prisma.itemVariant.findMany({
      where: {
        id: { in: [...stock.keys()] },
        item: {
          defaultStorageId: area.id,
          ...(search && {
            OR: [
              { nameEn: { contains: search, mode: 'insensitive' as const } },
              { nameEl: { contains: search, mode: 'insensitive' as const } },
            ],
          }),
        },
      },
      orderBy: [{ item: { nameEn: 'asc' } }, { code: 'asc' }],
      select: {
        id: true,
        code: true,
        packageQuantity: true,
        reorderPoint: true,
        purchaseUnit: { select: { nameEn: true, nameEl: true } },
        unit: { select: { code: true } },
        item: {
          select: {
            nameEn: true,
            nameEl: true,
            pieceWeight: true,
            category: { select: { nameEn: true, nameEl: true } },
          },
        },
      },
    });

    return variants.map((variant) => {
      const available = stock.get(variant.id)!;
      return {
        code: variant.code,
        nameEn: variant.item.nameEn,
        nameEl: variant.item.nameEl,
        category: variant.item.category,
        purchaseUnit: variant.purchaseUnit,
        packageQuantity: Number(variant.packageQuantity),
        unit: variant.unit.code,
        pieceWeight:
          variant.unit.code === 'kg' && variant.item.pieceWeight
            ? Number(variant.item.pieceWeight)
            : null,
        available,
        isLow:
          variant.reorderPoint !== null && available <= variant.reorderPoint,
      };
    });
  }

  async findStock() {
    const totals = await this.prisma.stockMovement.groupBy({
      by: ['itemVariantId'],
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
