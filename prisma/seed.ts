import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedRoles } from './seeds/roles.js';
import { seedDepartments } from './seeds/departments.js';
import { seedPositions } from './seeds/positions.js';
import { seedPlaces } from './seeds/places.js';
import { seedCategories, seedSubcategories, seedItems, seedItemVariants } from './seeds/items.js';
import { seedWeekdays } from './seeds/weekdays.js';
import { seedPositionSuggestions } from './seeds/suggestions.js';
import { seedPieceWeights } from './seeds/piece-weights.js';
import { seedUnitAbbreviations } from './seeds/unit-abbreviations.js';
import { seedUnits, seedPurchaseUnits, seedStorageLocations, seedBrands } from './seeds/lookups.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await seedRoles(prisma);
  await seedDepartments(prisma);
  await seedPositions(prisma);
  await seedPlaces(prisma);
  await seedUnits(prisma);
  await seedPurchaseUnits(prisma);
  await seedStorageLocations(prisma);
  await seedBrands(prisma);
  await seedWeekdays(prisma);
  await seedCategories(prisma);
  await seedSubcategories(prisma);
  await seedItems(prisma);
  await seedItemVariants(prisma);
  await seedPositionSuggestions(prisma);
  await seedPieceWeights(prisma);
  await seedUnitAbbreviations(prisma);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

