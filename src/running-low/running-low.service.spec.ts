import { vi } from 'vitest';
import { PrismaService } from '../prisma.service.js';
import { StorageAreasService } from '../storage-areas/storage-areas.service.js';
import { RunningLowService } from './running-low.service.js';

const manager = (departmentId: number, position: string) => ({
  departmentId,
  role: { name: 'manager' },
  position: { name: position },
});

describe('RunningLowService', () => {
  const prisma = {
    user: { findUniqueOrThrow: vi.fn() },
    runningLowFlag: { findMany: vi.fn() },
  };
  const storageAreas = { findStock: vi.fn() };
  const service = new RunningLowService(
    prisma as unknown as PrismaService,
    storageAreas as unknown as StorageAreasService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.runningLowFlag.findMany.mockResolvedValue([]);
    storageAreas.findStock.mockResolvedValue(new Map());
  });

  it('notifies nobody but managers', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({
      departmentId: null,
      role: { name: 'storekeeper' },
      position: { name: 'Storekeeper' },
    });

    expect(await service.findNotifications(1)).toEqual([]);
    expect(prisma.runningLowFlag.findMany).not.toHaveBeenCalled();
  });

  it('adds Tavern flags only for the chefs', async () => {
    const conditions = () =>
      prisma.runningLowFlag.findMany.mock.lastCall![0].where.OR;

    prisma.user.findUniqueOrThrow.mockResolvedValue(manager(1, 'Pastry Chef'));
    await service.findNotifications(1);
    expect(conditions()).toHaveLength(1);

    prisma.user.findUniqueOrThrow.mockResolvedValue(manager(2, 'Sous Chef'));
    await service.findNotifications(2);
    expect(conditions()[1]).toEqual({ user: { departmentId: 4 } });
  });

  it('shows what the app has in storage', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue(manager(1, 'Chef'));
    storageAreas.findStock.mockResolvedValue(new Map([[7, 100]]));
    prisma.runningLowFlag.findMany.mockResolvedValue([
      {
        createdAt: new Date(),
        user: { name: 'Cook' },
        itemVariant: {
          id: 7,
          code: 'V1',
          packageQuantity: 1.5,
          purchaseUnit: {},
          unit: { code: 'lt' },
          item: { nameEn: 'Water', nameEl: 'Νερό' },
        },
      },
    ]);

    const [notification] = await service.findNotifications(1);
    expect(notification.storageQuantity).toBe(100);
  });
});
