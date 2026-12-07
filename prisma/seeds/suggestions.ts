import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { readSheet } from './inventory-file.js';

const copiedPositions: Record<string, string> = { 'Pastry Cook': 'Pastry Chef' };

export async function seedPositionSuggestions(prisma: PrismaClient) {
    const positions = await prisma.position.findMany();
    const categories = await prisma.category.findMany();
    const items = await prisma.item.findMany();
    const categoryIds = new Map(categories.map((c) => [c.code, c.id]));
    const itemIds = new Map(items.map((i) => [i.code, i.id]));
    const categoryRows = await readSheet('PositionSuggestedCategory');
    const itemRows = await readSheet('PositionSuggestedItem');

    for (const position of positions) {
        const sourceName = copiedPositions[position.name] ?? position.name;

        await prisma.positionSuggestedCategory.createMany({
            data: categoryRows
                .filter((row) => row['Position EN'] === sourceName)
                .map((row) => ({ positionId: position.id, categoryId: categoryIds.get(row['category_id'])! })),
            skipDuplicates: true,
        });
        await prisma.positionSuggestedItem.createMany({
            data: itemRows
                .filter((row) => row['Position EN'] === sourceName)
                .map((row) => ({ positionId: position.id, itemId: itemIds.get(row['item_id'])! })),
            skipDuplicates: true,
        });
    }
}
