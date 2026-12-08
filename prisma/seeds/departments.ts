import type { PrismaClient } from '../../src/generated/prisma/client.js';

export const DEPARTMENT = {
    KITCHEN: 1,
    PASTRY: 2,
    BAR: 3,
    TAVERN: 4,
} as const;

const departments = [
    { id: DEPARTMENT.KITCHEN, name: "Kitchen" },
    { id: DEPARTMENT.PASTRY, name: "Pastry" },
    { id: DEPARTMENT.BAR, name: "Bar" },
    { id: DEPARTMENT.TAVERN, name: "Tavern" },
];

export async function seedDepartments(prisma: PrismaClient) {
    for (const department of departments) {
        await prisma.department.upsert({
            where: { id: department.id },
            update: { name: department.name },
            create: department,
        });
    }
}
