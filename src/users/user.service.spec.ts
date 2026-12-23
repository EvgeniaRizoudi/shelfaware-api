import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { UserService } from './user.service.js';

const KITCHEN = 1;
const TAVERN = 4;

const users: Record<number, object> = {
  1: {
    id: 1,
    departmentId: null,
    role: { name: 'admin' },
    position: { name: 'Admin' },
  },
  2: {
    id: 2,
    departmentId: KITCHEN,
    role: { name: 'manager' },
    position: { name: 'Pastry Chef' },
  },
  3: {
    id: 3,
    departmentId: KITCHEN,
    role: { name: 'staff' },
    position: { name: 'Cook (Hot)' },
  },
  4: {
    id: 4,
    departmentId: KITCHEN,
    role: { name: 'manager' },
    position: { name: 'Chef' },
  },
};

describe('UserService', () => {
  let service: UserService;
  const prisma = {
    user: {
      findUnique: vi.fn(({ where }: { where: { id: number } }) =>
        Promise.resolve(users[where.id] ?? null),
      ),
      findMany: vi.fn(() => Promise.resolve([])),
      update: vi.fn(() => Promise.resolve({})),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthService, useValue: {} },
      ],
    }).compile();
    service = module.get(UserService);
  });

  it('lists every user for an admin', async () => {
    await service.findAll(1);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { not: 1 } } }),
    );
  });

  it('lists only their own department for a manager', async () => {
    await service.findAll(2);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { not: 2 }, departmentId: { in: [KITCHEN] } },
      }),
    );
  });

  it('adds the Tavern to what a chef sees', async () => {
    await service.findAll(4);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { not: 4 }, departmentId: { in: [KITCHEN, TAVERN] } },
      }),
    );
  });

  it('stops a manager from deactivating themselves', async () => {
    await expect(service.setActive(2, 2, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('stops a manager from deactivating an admin', async () => {
    await expect(service.setActive(2, 1, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('stops an admin from deactivating themselves', async () => {
    await expect(service.setActive(1, 1, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets a manager deactivate staff in their department', async () => {
    await service.setActive(2, 3, false);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 3 }, data: { isActive: false } }),
    );
  });

  describe('a manager editing someone', () => {
    const dto = {
      name: 'New name',
      email: 'new@test.com',
      roleId: 4,
      departmentId: KITCHEN,
      positionId: 7,
    };
    const tx = prisma as typeof prisma & Record<string, unknown>;

    beforeEach(() => {
      tx.role = {
        findUnique: vi.fn(() => Promise.resolve({ id: 4, name: 'staff' })),
      };
      tx.position = {
        findUnique: vi.fn(() =>
          Promise.resolve({
            id: 7,
            departmentId: KITCHEN,
            role: { name: 'staff' },
          }),
        ),
      };
    });

    it('changes where they work but not who they are', async () => {
      await service.update(2, 3, dto);
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            name: undefined,
            email: undefined,
            roleId: 4,
            departmentId: KITCHEN,
            positionId: 7,
          },
        }),
      );
    });

    it('cannot change their role', async () => {
      tx.role = {
        findUnique: vi.fn(() => Promise.resolve({ id: 3, name: 'manager' })),
      };
      await expect(service.update(2, 3, dto)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });
});
