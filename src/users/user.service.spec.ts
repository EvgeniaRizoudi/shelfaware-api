import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { UserService } from './user.service.js';

const KITCHEN = 1;

const users: Record<number, object> = {
  1: { id: 1, departmentId: null, role: { name: 'admin' } },
  2: { id: 2, departmentId: KITCHEN, role: { name: 'manager' } },
  3: { id: 3, departmentId: KITCHEN, role: { name: 'staff' } },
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
      expect.objectContaining({ where: {} }),
    );
  });

  it('lists only their own department for a manager', async () => {
    await service.findAll(2);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { departmentId: KITCHEN } }),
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
});
