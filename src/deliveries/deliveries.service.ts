import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { receivingBatch } from '../batches/batches.js';
import { canReceive } from '../orders/order-rules.js';
import { PrismaService } from '../prisma.service.js';
import { packagesByExpiry, packagesByVariant } from './delivery-rules.js';
import { SaveDeliveryDto } from './dto/save-delivery.dto.js';

@Injectable()
export class DeliveriesService {
  constructor(private readonly prisma: PrismaService) {}

  // goods always arrive in the main storage
  async save(userId: number, { orderId, lines }: SaveDeliveryDto) {
    const variants = await this.prisma.itemVariant.findMany({
      where: { code: { in: lines.map((line) => line.code) } },
      select: { id: true, code: true, packageQuantity: true },
    });
    const byCode = new Map(variants.map((variant) => [variant.code, variant]));
    const delivered = lines.map((line, index) => {
      const variant = byCode.get(line.code);
      if (!variant) {
        throw new UnprocessableEntityException({
          message: 'Validation failed',
          errors: { [`lines.${index}.code`]: ['validation.invalid_selection'] },
        });
      }
      return {
        ...line,
        itemVariantId: variant.id,
        packageQuantity: Number(variant.packageQuantity),
      };
    });
    const totals = packagesByVariant(delivered);

    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { lines: true },
      });
      if (!order) {
        throw new NotFoundException();
      }
      // only one request can move the order on from this status
      const moved = await tx.order.updateMany({
        where: { id: orderId, status: order.status },
        data: { status: 'stored' },
      });
      if (!canReceive(order.type, order.status) || moved.count === 0) {
        throw new ConflictException();
      }
      for (const line of order.lines) {
        await tx.orderLine.update({
          where: { id: line.id },
          data: { receivedQuantity: totals.get(line.itemVariantId) ?? 0 },
        });
      }
      for (const line of delivered) {
        const barcode = {
          itemVariantId: line.itemVariantId,
          amount: line.amount,
        };
        await tx.barcode.upsert({
          where: { code: line.barcode },
          create: { code: line.barcode, ...barcode },
          update: barcode,
        });
      }
      for (const received of packagesByExpiry(delivered)) {
        const { itemVariantId, quantity, expiresOn } = received;
        await tx.stockMovement.create({
          data: {
            itemVariantId,
            quantity,
            batchId: await receivingBatch(tx, itemVariantId, expiresOn),
            type: 'receipt',
            reference: `ORDER-${orderId}`,
            userId,
          },
        });
      }
      const receivedIds = [...totals]
        .filter(([, quantity]) => quantity > 0)
        .map(([itemVariantId]) => itemVariantId);
      await tx.runningLowFlag.deleteMany({
        where: { itemVariantId: { in: receivedIds } },
      });
    });
  }
}
