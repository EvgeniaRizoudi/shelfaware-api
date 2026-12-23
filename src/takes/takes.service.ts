import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { findBatchStock } from '../batches/batches.js';
import { takeFromBatches } from '../batches/fefo.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { MAIN, takePlaces } from '../places/place-access.js';
import { PlaceAreaDto } from '../places/place-area.dto.js';
import { findWorker } from '../places/worker.js';
import { StorageAreaItemDto } from '../storage-areas/dto/storage-area-item.dto.js';
import { StorageAreasService } from '../storage-areas/storage-areas.service.js';
import { CreateTakeDto, ScannedTakeDto } from './dto/create-take.dto.js';
import { fitToStock, toPackages } from './take-rules.js';

@Injectable()
export class TakesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageAreas: StorageAreasService,
  ) {}

  async findAreas(userId: number): Promise<PlaceAreaDto[]> {
    const [worker, areas] = await Promise.all([
      findWorker(this.prisma, userId),
      this.storageAreas.findAll(),
    ]);
    const result = areas.map(async (area) => {
      const places = takePlaces(worker, area.code);
      if (places.length === 1 && places[0].id === null) {
        return { ...area, places };
      }
      const shelves = await Promise.all(
        places.map((place) =>
          this.storageAreas.findItems(area.code, undefined, place.id),
        ),
      );
      const codes = shelves.flat().map((item) => item.code);
      return { ...area, itemCount: new Set(codes).size, places };
    });
    return (await Promise.all(result)).filter((area) => area.places.length > 0);
  }

  async findItems(
    userId: number,
    areaCode: string,
    placeCode: string,
  ): Promise<StorageAreaItemDto[]> {
    const worker = await findWorker(this.prisma, userId);
    const place = takePlaces(worker, areaCode).find(
      (place) => place.code === placeCode,
    );
    if (!place) {
      throw new ForbiddenException();
    }
    return this.storageAreas.findItems(areaCode, undefined, place.id);
  }

  async findBarcode(code: string): Promise<ScannedTakeDto> {
    const barcode = await this.prisma.barcode.findUnique({
      where: { code },
      select: {
        amount: true,
        itemVariant: {
          select: {
            code: true,
            item: {
              select: { defaultStorage: { select: { code: true } } },
            },
          },
        },
      },
    });
    if (!barcode) {
      throw new NotFoundException();
    }
    return {
      code: barcode.itemVariant.code,
      amount: Number(barcode.amount),
      areaCode: barcode.itemVariant.item.defaultStorage.code,
    };
  }

  async create(userId: number, { lines }: CreateTakeDto): Promise<void> {
    const worker = await findWorker(this.prisma, userId);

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
      const places = lines.map((line) => {
        const area = byCode.get(line.code)!.item.defaultStorage.code;
        const place = takePlaces(worker, area).find(
          (place) => place.code === (line.place ?? MAIN),
        );
        if (!place) {
          throw new ForbiddenException();
        }
        return place;
      });

      // Two people taking the same product wait for each other
      const ids = variants.map((variant) => variant.id);
      await tx.$queryRaw`SELECT id FROM "ItemVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      const batches = await findBatchStock(tx, { itemVariantId: { in: ids } });
      const stock = new Map(
        [...batches].map(([key, list]) => [
          key,
          list.reduce((sum, batch) => sum + batch.quantity, 0),
        ]),
      );

      const movements = lines.flatMap((line, index) => {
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
        const placeId = places[index].id;
        const key = `${variant.id} ${placeId}`;
        const available = stock.get(key) ?? 0;
        const taken = fitToStock(requested, available);
        if (taken === null) {
          return this.reject(index, 'amount', 'validation.not_enough_stock');
        }
        stock.set(key, available - taken);
        return takeFromBatches(
          batches.get(key) ?? [],
          taken,
          line.expiresOn ? new Date(line.expiresOn) : undefined,
        ).map((part) => ({
          itemVariantId: variant.id,
          type: 'take',
          quantity: -part.quantity,
          batchId: part.batchId,
          userId,
          placeId,
        }));
      });

      await tx.stockMovement.createMany({ data: movements });
    });
  }

  private reject(index: number, field: string, message: string): never {
    throw new UnprocessableEntityException({
      message: 'Validation failed',
      errors: { [`lines.${index}.${field}`]: [message] },
    });
  }
}
