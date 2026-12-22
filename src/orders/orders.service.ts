import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { findBatchStock, receivingBatch } from '../batches/batches.js';
import { takeFromBatches } from '../batches/fefo.js';
import { PrismaService } from '../prisma.service.js';
import { OrderDetailDto, OrderSummaryDto } from './dto/order.dto.js';
import { OrderLineDto, SaveOrderDto } from './dto/save-order.dto.js';
import { SetOrderStatusDto } from './dto/set-order-status.dto.js';
import { MAIN, orderPlaces } from '../places/place-access.js';
import { findWorker, type FoundWorker } from '../places/worker.js';
import {
  availableStatuses,
  canReceive,
  changesStock,
  handlesOrders,
  isEditable,
  nextStatus,
  orderType,
  type OrderType,
} from './order-rules.js';

const orderInclude = {
  user: { select: { name: true, email: true } },
  department: { select: { name: true } },
  place: { select: { code: true, nameEn: true, nameEl: true } },
  lines: {
    orderBy: { id: 'asc' },
    include: {
      itemVariant: {
        select: {
          code: true,
          packageQuantity: true,
          purchaseUnit: {
            select: {
              nameEn: true,
              nameEl: true,
              shortEn: true,
              shortEl: true,
            },
          },
          unit: { select: { code: true } },
          item: {
            select: {
              nameEn: true,
              nameEl: true,
              defaultStorage: { select: { nameEn: true, nameEl: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;
type Tx = Prisma.TransactionClient;
@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number): Promise<OrderSummaryDto[]> {
    const user = await findWorker(this.prisma, userId);
    const orders = await this.prisma.order.findMany({
      where: handlesOrders(user.roleName) ? {} : { userId },
      orderBy: { id: 'desc' },
      include: orderInclude,
    });
    return orders.map((order) => this.toSummary(order, user));
  }

  async findOne(userId: number, id: number): Promise<OrderDetailDto> {
    const user = await findWorker(this.prisma, userId);
    const order = await this.findVisible(user, id);

    return {
      ...this.toSummary(order, user),
      canEdit: order.userId === user.id && isEditable(order.status),
      lines: order.lines.map(({ itemVariant, ...line }) => ({
        code: itemVariant.code,
        nameEn: itemVariant.item.nameEn,
        nameEl: itemVariant.item.nameEl,
        area: itemVariant.item.defaultStorage,
        purchaseUnit: itemVariant.purchaseUnit,
        packageQuantity: Number(itemVariant.packageQuantity),
        unit: itemVariant.unit.code,
        quantity: line.quantity,
        receivedQuantity:
          line.receivedQuantity === null ? null : Number(line.receivedQuantity),
        boughtElsewhere: line.boughtElsewhere,
      })),
    };
  }

  // one receipt can hold several places, each becomes its own order
  async create(userId: number, { lines }: SaveOrderDto) {
    const user = await findWorker(this.prisma, userId);
    const data = await this.toLines(user, lines);
    const placeIds = [...new Set(data.map((line) => line.placeId))];

    const orders = await this.prisma.$transaction(
      placeIds.map((placeId) =>
        this.prisma.order.create({
          data: {
            type: orderType(placeId),
            status: 'new',
            userId,
            departmentId: user.departmentId,
            placeId,
            lines: {
              create: data
                .filter((line) => line.placeId === placeId)
                .map(({ itemVariantId, quantity }) => ({
                  itemVariantId,
                  quantity,
                })),
            },
          },
        }),
      ),
    );
    return Promise.all(orders.map((order) => this.findOne(userId, order.id)));
  }

  async update(userId: number, id: number, { lines }: SaveOrderDto) {
    const user = await findWorker(this.prisma, userId);
    const { place } = await this.assertOwner(user, id);
    const data = (
      await this.toLines(
        user,
        lines.map((line) => ({ ...line, place: place?.code ?? MAIN })),
      )
    ).map(({ itemVariantId, quantity }) => ({ itemVariantId, quantity }));

    await this.prisma.$transaction(async (tx) => {
      await this.moveIfEditable(tx, id, { updatedAt: new Date() });
      await tx.orderLine.deleteMany({ where: { orderId: id } });
      await tx.orderLine.createMany({
        data: data.map((line) => ({ ...line, orderId: id })),
      });
    });
    return this.findOne(userId, id);
  }

  async cancel(userId: number, id: number) {
    const user = await findWorker(this.prisma, userId);
    await this.assertOwner(user, id);
    await this.moveIfEditable(this.prisma, id, { status: 'cancelled' });
    return this.findOne(userId, id);
  }

  async setBoughtElsewhere(
    userId: number,
    id: number,
    code: string,
    boughtElsewhere: boolean,
  ) {
    const user = await findWorker(this.prisma, userId);
    if (!handlesOrders(user.roleName)) {
      throw new ForbiddenException();
    }
    const order = await this.findVisible(user, id);
    if (!canReceive(order.type, order.status)) {
      throw new ConflictException();
    }
    const line = order.lines.find((line) => line.itemVariant.code === code);
    if (!line) {
      throw new NotFoundException();
    }
    await this.prisma.orderLine.update({
      where: { id: line.id },
      data: { boughtElsewhere },
    });
    return this.findOne(userId, id);
  }

  async setStatus(
    userId: number,
    id: number,
    { status, received = [] }: SetOrderStatusDto,
  ) {
    const user = await findWorker(this.prisma, userId);
    if (!handlesOrders(user.roleName)) {
      throw new ForbiddenException();
    }
    const order = await this.findVisible(user, id);
    const allowed = availableStatuses(order.type as OrderType, order.status);
    if (!allowed.includes(status)) {
      throw new ConflictException();
    }

    await this.prisma.$transaction(async (tx) => {
      // only one request can move the order on from this status
      const moved = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status },
      });
      if (moved.count === 0) {
        throw new ConflictException();
      }
      if (changesStock(status)) {
        await this.moveStock(tx, userId, order, received);
      }
    });
    return this.findOne(userId, id);
  }

  private async moveStock(
    tx: Tx,
    userId: number,
    order: OrderRow,
    received: { code: string; quantity: number }[],
  ) {
    const actual = new Map(received.map((line) => [line.code, line.quantity]));
    const lines = order.lines.map((line) => ({
      ...line,
      actual: actual.get(line.itemVariant.code) ?? line.quantity,
    }));
    for (const line of lines) {
      await tx.orderLine.update({
        where: { id: line.id },
        data: { receivedQuantity: line.actual },
      });
    }
    const arrived = lines.filter((line) => line.actual > 0);
    const movement = (line: (typeof lines)[number]) => ({
      itemVariantId: line.itemVariantId,
      reference: `ORDER-${order.id}`,
      userId,
    });

    if (order.type === 'purchase') {
      for (const line of arrived) {
        await tx.stockMovement.create({
          data: {
            ...movement(line),
            type: 'receipt',
            quantity: line.actual,
            batchId: await receivingBatch(tx, line.itemVariantId),
          },
        });
      }
      return;
    }

    await this.assertInMainStorage(tx, order, arrived);
    const stock = await findBatchStock(tx, {
      itemVariantId: { in: arrived.map((line) => line.itemVariantId) },
      placeId: null,
    });
    await tx.stockMovement.createMany({
      data: arrived.flatMap((line) =>
        takeFromBatches(
          stock.get(`${line.itemVariantId} null`) ?? [],
          line.actual,
        ).flatMap(({ batchId, quantity }) => {
          const move = { ...movement(line), type: 'transfer', batchId };
          return [
            { ...move, quantity: -quantity },
            { ...move, quantity, placeId: order.placeId },
          ];
        }),
      ),
    });
  }

  private async assertInMainStorage(
    tx: Tx,
    order: OrderRow,
    lines: { id: number; itemVariantId: number; actual: number }[],
  ) {
    if (lines.length === 0) {
      return;
    }
    const ids = lines.map((line) => line.itemVariantId);
    await tx.$queryRaw`SELECT id FROM "ItemVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
    const totals = await tx.stockMovement.groupBy({
      by: ['itemVariantId'],
      where: { itemVariantId: { in: ids }, placeId: null },
      _sum: { quantity: true },
    });
    const stock = new Map(
      totals.map((total) => [total.itemVariantId, Number(total._sum.quantity)]),
    );
    for (const line of lines) {
      if (line.actual > (stock.get(line.itemVariantId) ?? 0) + 0.001) {
        const index = order.lines.findIndex((l) => l.id === line.id);
        this.reject(index, 'validation.not_enough_stock');
      }
    }
  }

  private async toLines(user: FoundWorker, lines: OrderLineDto[]) {
    const variants = await this.prisma.itemVariant.findMany({
      where: { code: { in: lines.map((line) => line.code) } },
      select: {
        id: true,
        code: true,
        item: { select: { defaultStorage: { select: { code: true } } } },
      },
    });
    const byCode = new Map(variants.map((variant) => [variant.code, variant]));

    return lines.map((line, index) => {
      const variant = byCode.get(line.code);
      if (!variant) {
        return this.reject(index, 'validation.invalid_selection');
      }
      const places = orderPlaces(user, variant.item.defaultStorage.code);
      const place = line.place
        ? places.find((place) => place.code === line.place)
        : places[0];
      if (!place) {
        throw new ForbiddenException();
      }
      return {
        itemVariantId: variant.id,
        quantity: line.quantity,
        placeId: place.id,
      };
    });
  }

  private async moveIfEditable(
    client: Tx,
    id: number,
    data: Prisma.OrderUpdateManyMutationInput,
  ) {
    const moved = await client.order.updateMany({
      where: { id, status: { in: ['new', 'read'] } },
      data,
    });
    if (moved.count === 0) {
      throw new ConflictException();
    }
  }

  private async assertOwner(user: FoundWorker, id: number) {
    const order = await this.findVisible(user, id);
    if (order.userId !== user.id) {
      throw new ForbiddenException();
    }
    return order;
  }

  private async findVisible(user: FoundWorker, id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });
    if (!order || (order.userId !== user.id && !handlesOrders(user.roleName))) {
      throw new NotFoundException();
    }
    return order;
  }

  private toSummary(order: OrderRow, user: FoundWorker): OrderSummaryDto {
    return {
      id: order.id,
      type: order.type,
      status: order.status,
      createdAt: order.createdAt,
      requestedBy: order.user.name ?? order.user.email,
      department: order.department?.name ?? null,
      place: order.place,
      lineCount: order.lines.length,
      availableStatuses: handlesOrders(user.roleName)
        ? availableStatuses(order.type as OrderType, order.status)
        : [],
      nextStatus: handlesOrders(user.roleName)
        ? nextStatus(order.type as OrderType, order.status)
        : null,
      canReceive:
        handlesOrders(user.roleName) && canReceive(order.type, order.status),
    };
  }

  private reject(index: number, message: string): never {
    throw new UnprocessableEntityException({
      message: 'Validation failed',
      errors: { [`lines.${index}.quantity`]: [message] },
    });
  }
}
