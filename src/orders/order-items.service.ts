import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { ROLE_NAME } from '../roles/role-names.js';
import { orderPlaces, type Place } from '../places/place-access.js';
import { PlaceAreaDto } from '../places/place-area.dto.js';
import { findWorker } from '../places/worker.js';
import {
  nameMatches,
  StorageAreasService,
} from '../storage-areas/storage-areas.service.js';
import { OrderItemDto } from './dto/order-item.dto.js';
import { orderType } from './order-rules.js';

const SHELF_LOW_PACKAGES = 1;
// the F&B Manager's own list holds everything, so it does not narrow anything
export const IGNORED_SUGGESTION_POSITION = 'F&B Manager';

const variantSelect = {
  id: true,
  code: true,
  packageQuantity: true,
  reorderPoint: true,
  purchaseUnit: {
    select: { nameEn: true, nameEl: true, shortEn: true, shortEl: true },
  },
  unit: { select: { code: true } },
  item: {
    select: {
      nameEn: true,
      nameEl: true,
      category: { select: { nameEn: true, nameEl: true } },
      subcategory: { select: { nameEn: true, nameEl: true } },
    },
  },
} satisfies Prisma.ItemVariantSelect;

type Variant = Prisma.ItemVariantGetPayload<{ select: typeof variantSelect }>;

@Injectable()
export class OrderItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageAreas: StorageAreasService,
  ) {}

  async findAreas(userId: number): Promise<PlaceAreaDto[]> {
    const [worker, areas] = await Promise.all([
      findWorker(this.prisma, userId),
      this.storageAreas.findAll(),
    ]);
    return areas
      .map((area) => ({ ...area, places: orderPlaces(worker, area.code) }))
      .filter((area) => area.places.length > 0);
  }

  async search(
    userId: number,
    areaCode: string,
    search: string,
    requested?: string,
  ): Promise<OrderItemDto[]> {
    const { user, areaId, place } = await this.open(
      userId,
      areaCode,
      requested,
    );
    const variants = await this.prisma.itemVariant.findMany({
      where: {
        item: {
          defaultStorageId: areaId,
          OR: nameMatches(search),
        },
      },
      orderBy: [{ item: { nameEn: 'asc' } }, { code: 'asc' }],
      select: variantSelect,
    });
    return this.toItems(user.id, place, variants);
  }

  // low stock first, then what this user ordered before
  async suggest(
    userId: number,
    areaCode: string,
    requested?: string,
  ): Promise<OrderItemDto[]> {
    const { user, areaId, place } = await this.open(
      userId,
      areaCode,
      requested,
    );
    const [stock, flags, ordered] = await Promise.all([
      this.findStock(place.id),
      this.prisma.runningLowFlag.findMany({ select: { itemVariantId: true } }),
      this.prisma.orderLine.findMany({
        where: {
          order: {
            userId,
            placeId: place.id,
            status: { not: 'cancelled' },
          },
        },
        select: { itemVariantId: true },
      }),
    ]);
    const orderedIds = new Set(ordered.map((line) => line.itemVariantId));
    const flaggedIds = new Set(flags.map((flag) => flag.itemVariantId));

    const variants = await this.prisma.itemVariant.findMany({
      where: {
        id: {
          in: [...new Set([...stock.keys(), ...orderedIds, ...flaggedIds])],
        },
        item: { defaultStorageId: areaId },
      },
      orderBy: [{ item: { nameEn: 'asc' } }, { code: 'asc' }],
      select: variantSelect,
    });
    const items = await this.toItems(user.id, place, variants);

    let departmentItems: Set<string> | null = null;
    if (user.roleName === ROLE_NAME.MANAGER && place.id === null) {
      const rows = await this.prisma.itemVariant.findMany({
        where: {
          id: { in: variants.map((variant) => variant.id) },
          item: {
            suggestedFor: {
              some: {
                position: {
                  departmentId: user.departmentId,
                  name: { not: IGNORED_SUGGESTION_POSITION },
                },
              },
            },
          },
        },
        select: { code: true },
      });
      departmentItems = new Set(rows.map((row) => row.code));
    }

    // flagged by a person counts like low stock
    const flaggedCodes = new Set(
      variants.filter((v) => flaggedIds.has(v.id)).map((v) => v.code),
    );
    const low = items.filter(
      (item) =>
        (item.isLow || flaggedCodes.has(item.code)) &&
        (!departmentItems || departmentItems.has(item.code)),
    );
    const lowCodes = new Set(low.map((item) => item.code));
    const orderedCodes = new Set(
      variants.filter((v) => orderedIds.has(v.id)).map((v) => v.code),
    );
    const usual = items.filter(
      (item) => orderedCodes.has(item.code) && !lowCodes.has(item.code),
    );
    return [...low, ...usual];
  }

  private async toItems(
    userId: number,
    place: Place,
    variants: Variant[],
  ): Promise<OrderItemDto[]> {
    const isShelf = place.id !== null;
    const [stock, lines] = await Promise.all([
      this.findStock(place.id),
      this.prisma.orderLine.findMany({
        where: {
          itemVariantId: { in: variants.map((variant) => variant.id) },
          order: {
            userId,
            placeId: place.id,
            status: { not: 'cancelled' },
          },
        },
        orderBy: { id: 'asc' },
        select: { itemVariantId: true, quantity: true },
      }),
    ]);
    const lastQuantity = new Map(
      lines.map((line) => [line.itemVariantId, line.quantity]),
    );

    return variants.map((variant) => {
      const available = stock.get(variant.id) ?? 0;
      const isLow = isShelf
        ? stock.has(variant.id) && available < SHELF_LOW_PACKAGES
        : stock.has(variant.id) &&
          variant.reorderPoint !== null &&
          available <= variant.reorderPoint;
      return {
        code: variant.code,
        nameEn: variant.item.nameEn,
        nameEl: variant.item.nameEl,
        category: variant.item.category,
        subcategory: variant.item.subcategory,
        purchaseUnit: variant.purchaseUnit,
        packageQuantity: Number(variant.packageQuantity),
        unit: variant.unit.code,
        available,
        isLow,
        quantity: lastQuantity.get(variant.id) ?? 1,
      };
    });
  }

  // every product that ever had stock here, also the ones now at zero
  private async findStock(placeId: number | null) {
    const totals = await this.prisma.stockMovement.groupBy({
      by: ['itemVariantId'],
      where: { placeId },
      _sum: { quantity: true },
    });
    return new Map(
      totals.map((total) => [total.itemVariantId, Number(total._sum.quantity)]),
    );
  }

  private async open(userId: number, areaCode: string, requested?: string) {
    const user = await findWorker(this.prisma, userId);
    const places = orderPlaces(user, areaCode);
    const place = requested
      ? places.find((place) => place.code === requested)
      : places[0];
    if (!place) {
      throw new ForbiddenException();
    }
    const area = await this.prisma.storageLocation.findUnique({
      where: { code: areaCode },
      select: { id: true },
    });
    if (!area) {
      throw new NotFoundException();
    }
    return { user, areaId: area.id, place };
  }
}
