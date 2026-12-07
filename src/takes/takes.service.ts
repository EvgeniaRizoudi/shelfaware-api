import {
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { StorageAreaDto } from '../storage-areas/dto/storage-area.dto.js';
import { StorageAreasService } from '../storage-areas/storage-areas.service.js';
import { CreateTakeDto } from './dto/create-take.dto.js';
import { canTakeFrom, fitToStock, toPackages } from './take-rules.js';

@Injectable()
export class TakesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageAreas: StorageAreasService,
  ) {}

  async findAreas(userId: number): Promise<StorageAreaDto[]> {
    const [roleName, areas] = await Promise.all([
      this.findRoleName(userId),
      this.storageAreas.findAll(),
    ]);
    return areas.filter((area) => canTakeFrom(roleName, area.code));
  }

  async create(userId: number, { lines }: CreateTakeDto): Promise<void> {
    const roleName = await this.findRoleName(userId);

    await this.prisma.$transaction(async (tx) => {
      const variants = await tx.itemVariant.findMany({
        where: { code: { in: lines.map((line) => line.code) } },
        select: {
          id: true,
          code: true,
          packageQuantity: true,
          unit: { select: { code: true } },
          item: {
            select: {
              pieceWeight: true,
              defaultStorage: { select: { code: true } },
            },
          },
        },
      });
      const byCode = new Map(
        variants.map((variant) => [variant.code, variant]),
      );
      if (lines.some((line) => !byCode.has(line.code))) {
        this.reject(0, 'code', 'validation.invalid_selection');
      }
      if (
        variants.some(
          (variant) => !canTakeFrom(roleName, variant.item.defaultStorage.code),
        )
      ) {
        throw new ForbiddenException();
      }

      // Two people taking the same product wait for each other
      const ids = variants.map((variant) => variant.id);
      await tx.$queryRaw`SELECT id FROM "ItemVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      const totals = await tx.stockMovement.groupBy({
        by: ['itemVariantId'],
        where: { itemVariantId: { in: ids } },
        _sum: { quantity: true },
      });
      const stock = new Map(
        totals.map((total) => [
          total.itemVariantId,
          Number(total._sum.quantity),
        ]),
      );

      const movements = lines.map((line, index) => {
        const variant = byCode.get(line.code)!;
        const requested = toPackages(
          line.amount,
          line.measure,
          Number(variant.packageQuantity),
          variant.unit.code === 'kg' && variant.item.pieceWeight
            ? Number(variant.item.pieceWeight)
            : null,
        );
        if (requested === null) {
          return this.reject(index, 'amount', 'validation.invalid_amount');
        }
        const available = stock.get(variant.id) ?? 0;
        const taken = fitToStock(requested, available);
        if (taken === null) {
          return this.reject(index, 'amount', 'validation.not_enough_stock');
        }
        stock.set(variant.id, available - taken);
        return {
          itemVariantId: variant.id,
          type: 'take',
          quantity: -taken,
          userId,
        };
      });

      await tx.stockMovement.createMany({ data: movements });
    });
  }

  private async findRoleName(userId: number) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return user.role.name;
  }

  private reject(index: number, field: string, message: string): never {
    throw new UnprocessableEntityException({
      message: 'Validation failed',
      errors: { [`lines.${index}.${field}`]: [message] },
    });
  }
}
