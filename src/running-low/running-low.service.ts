import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { IGNORED_SUGGESTION_POSITION } from '../orders/order-items.service.js';
import { PrismaService } from '../prisma.service.js';
import { StorageAreasService } from '../storage-areas/storage-areas.service.js';
import {
  ROLE_NAME,
  TAVERN_DEPARTMENT_ID,
  TAVERN_REGISTRAR_POSITIONS,
} from '../roles/role-names.js';
import { RunningLowNotificationDto } from './dto/running-low-notification.dto.js';

@Injectable()
export class RunningLowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageAreas: StorageAreasService,
  ) {}

  async findCodes(): Promise<string[]> {
    const flags = await this.prisma.runningLowFlag.findMany({
      select: { itemVariant: { select: { code: true } } },
    });
    return flags.map((flag) => flag.itemVariant.code);
  }

  async flag(userId: number, code: string): Promise<void> {
    const variant = await this.prisma.itemVariant.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!variant) {
      throw new NotFoundException();
    }
    // a second tap keeps who flagged it first
    await this.prisma.runningLowFlag.upsert({
      where: { itemVariantId: variant.id },
      create: { itemVariantId: variant.id, userId },
      update: {},
    });
  }

  async unflag(code: string): Promise<void> {
    await this.prisma.runningLowFlag.deleteMany({
      where: { itemVariant: { code } },
    });
  }

  // only for managers: what their department uses
  async findNotifications(
    userId: number,
  ): Promise<RunningLowNotificationDto[]> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        departmentId: true,
        role: { select: { name: true } },
        position: { select: { name: true } },
      },
    });
    if (user.role.name !== ROLE_NAME.MANAGER || user.departmentId === null) {
      return [];
    }

    const relevant: Prisma.RunningLowFlagWhereInput[] = [
      {
        itemVariant: {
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
      },
    ];
    // the chefs also answer for the Tavern, which has no manager
    if (TAVERN_REGISTRAR_POSITIONS.includes(user.position.name)) {
      relevant.push({ user: { departmentId: TAVERN_DEPARTMENT_ID } });
    }

    const flags = await this.prisma.runningLowFlag.findMany({
      where: { OR: relevant },
      orderBy: { createdAt: 'desc' },
      select: {
        createdAt: true,
        user: { select: { name: true } },
        itemVariant: {
          select: {
            id: true,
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
            item: { select: { nameEn: true, nameEl: true } },
          },
        },
      },
    });
    // so a manager can spot a count that does not match the shelf
    const stock = await this.storageAreas.findStock();
    return flags.map((flag) => ({
      code: flag.itemVariant.code,
      nameEn: flag.itemVariant.item.nameEn,
      nameEl: flag.itemVariant.item.nameEl,
      storageQuantity: stock.get(flag.itemVariant.id) ?? 0,
      purchaseUnit: flag.itemVariant.purchaseUnit,
      packageQuantity: Number(flag.itemVariant.packageQuantity),
      unit: flag.itemVariant.unit.code,
      userName: flag.user.name,
      createdAt: flag.createdAt.toISOString(),
    }));
  }
}
