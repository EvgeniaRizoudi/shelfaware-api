import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const DEMO_REFERENCE = 'DEMO-SHELF';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const places = await prisma.place.findMany({ include: { positions: true } });
  for (const place of places) {
    if (await prisma.stockMovement.count({ where: { placeId: place.id, reference: DEMO_REFERENCE } }))
      continue;
    const positionIds = place.positions
      .filter((position) => !['Chef', 'Sous Chef', 'F&B Manager'].includes(position.name))
      .map((position) => position.id);
    // the tavern positions have no product lists of their own, so it borrows the kitchen's
    const suggestedFor = positionIds.length && place.code !== 'TAVERN'
      ? { some: { positionId: { in: positionIds } } }
      : { some: { position: { name: 'Cook (Restaurants)' } } };
    for (const code of ['DRY', 'BEV']) {
      const variants = await prisma.itemVariant.findMany({
        where: { item: { defaultStorage: { code }, suggestedFor } },
        orderBy: { id: 'asc' },
        take: 10,
      });
      await prisma.stockMovement.createMany({
        data: variants.map((variant, index) => ({
          itemVariantId: variant.id,
          placeId: place.id,
          type: 'transfer',
          // the first four are almost empty
          quantity: index < 4 ? 0.2 : 3,
          reference: DEMO_REFERENCE,
        })),
      });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
