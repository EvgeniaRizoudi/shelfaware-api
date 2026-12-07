import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const DEMO_REFERENCE = 'DEMO';
const DEMO_REORDER_POINT = 5;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  if (await prisma.stockMovement.count({ where: { reference: DEMO_REFERENCE } })) return;

  const variants = await prisma.itemVariant.findMany({ orderBy: { id: 'asc' } });
  const stocked = variants.filter((_, index) => index % 3 === 0);

  await prisma.itemVariant.updateMany({
    where: { id: { in: stocked.map((v) => v.id) } },
    data: { reorderPoint: DEMO_REORDER_POINT },
  });
  await prisma.stockMovement.createMany({
    data: stocked.map((variant, index) => ({
      itemVariantId: variant.id,
      type: 'receipt',
      quantity: (index * 7) % 30 + 1,
      reference: DEMO_REFERENCE,
    })),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
