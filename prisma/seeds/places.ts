import type { PrismaClient } from '../../src/generated/prisma/client.js';

// staff work with one shelf, managers choose between theirs
const placesByPosition: Record<string, string[]> = {
    Chef: ['MAIN_KITCHEN', 'TAVERN', 'PASTRY'],
    'Sous Chef': ['MAIN_KITCHEN', 'TAVERN', 'PASTRY'],
    'Cook (Breakfast)': ['MAIN_KITCHEN'],
    'Cook (Cold)': ['MAIN_KITCHEN'],
    'Cook (Hot)': ['MAIN_KITCHEN'],
    'Cook (Veggies)': ['MAIN_KITCHEN'],
    'Cook (Restaurants)': ['MAIN_KITCHEN'],
    Butcher: ['MAIN_KITCHEN'],
    'Dish Head': ['MAIN_KITCHEN'],
    'Cook (Tavern)': ['TAVERN'],
    'Dish Head (Tavern)': ['TAVERN'],
    'Pastry Chef': ['PASTRY'],
    'Pastry Cook': ['PASTRY'],
    'Barman (Main Bar)': ['MAIN_BAR'],
    'Barman (Other Bars)': ['POOL_BAR'],
    'F&B Manager': ['MAIN_BAR', 'POOL_BAR'],
};

export async function seedPlaces(prisma: PrismaClient) {
    for (const [name, codes] of Object.entries(placesByPosition)) {
        await prisma.position.update({
            where: { name },
            data: { places: { set: codes.map((code) => ({ code })) } },
        });
    }
}
