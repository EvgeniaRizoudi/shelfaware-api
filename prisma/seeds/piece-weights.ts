import { readFileSync } from 'node:fs';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

export async function seedPieceWeights(prisma: PrismaClient) {
    const file = new URL('./data/piece-weights.csv', import.meta.url);
    const rows = readFileSync(file, 'utf8').trim().split('\n').slice(1);
    for (const row of rows) {
        const [code, , grams] = row.split(',');
        await prisma.item.update({
            where: { code },
            data: { pieceWeight: Number(grams) / 1000 },
        });
    }
}
