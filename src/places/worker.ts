import { PrismaService } from '../prisma.service.js';

export type FoundWorker = Awaited<ReturnType<typeof findWorker>>;

export async function findWorker(prisma: PrismaService, userId: number) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      departmentId: true,
      role: { select: { name: true } },
      position: { select: { places: { orderBy: { id: 'asc' } } } },
    },
  });
  return {
    id: user.id,
    departmentId: user.departmentId,
    roleName: user.role.name,
    places: user.position.places,
  };
}
