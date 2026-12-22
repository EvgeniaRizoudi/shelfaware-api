import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { defaultExpiry } from '../src/batches/batches.js';
import { shelfLifeDays } from '../src/batches/shelf-life.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// gives stock recorded without a date the default expiry, counted from today
const variants = await prisma.itemVariant.findMany({
  where: {
    item: { hasExpiryTracking: true },
    movements: { some: { batchId: null } },
  },
  select: {
    id: true,
    item: {
      select: {
        category: { select: { nameEn: true } },
        subcategory: { select: { nameEn: true } },
      },
    },
  },
});

for (const { id, item } of variants) {
  const expiresOn = defaultExpiry(
    shelfLifeDays({
      category: item.category.nameEn,
      subcategory: item.subcategory.nameEn,
    }),
  );
  const batch = await prisma.batch.upsert({
    where: { itemVariantId_expiresOn: { itemVariantId: id, expiresOn } },
    create: { itemVariantId: id, expiresOn },
    update: {},
  });
  await prisma.stockMovement.updateMany({
    where: { itemVariantId: id, batchId: null },
    data: { batchId: batch.id },
  });
}

console.log(`Dated the stock of ${variants.length} products`);
await prisma.$disconnect();
