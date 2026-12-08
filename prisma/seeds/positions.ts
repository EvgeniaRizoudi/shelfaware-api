import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { DEPARTMENT } from './departments.js';
import { ROLE } from './roles.js';

const D = DEPARTMENT;
const R = ROLE;

export const POSITION = {
    ADMIN: 1,
    STOREKEEPER: 2,
} as const;

const positions = [
    { id: POSITION.ADMIN, name: "Admin", departmentId: null, roleId: R.ADMIN },
    { id: POSITION.STOREKEEPER, name: "Storekeeper", departmentId: null, roleId: R.STOREKEEPER },

    { id: 3, name: "Chef", departmentId: D.KITCHEN, roleId: R.MANAGER },
    { id: 4, name: "Sous Chef", departmentId: D.KITCHEN, roleId: R.MANAGER },
    { id: 5, name: "Cook (Breakfast)", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 6, name: "Cook (Cold)", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 7, name: "Cook (Hot)", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 8, name: "Cook (Veggies)", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 9, name: "Cook (Restaurants)", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 10, name: "Butcher", departmentId: D.KITCHEN, roleId: R.STAFF },
    { id: 11, name: "Dish Head", departmentId: D.KITCHEN, roleId: R.STAFF },

    { id: 17, name: "Cook (Tavern)", departmentId: D.TAVERN, roleId: R.STAFF },
    { id: 18, name: "Dish Head (Tavern)", departmentId: D.TAVERN, roleId: R.STAFF },

    { id: 12, name: "Pastry Chef", departmentId: D.PASTRY, roleId: R.MANAGER },
    { id: 16, name: "Pastry Cook", departmentId: D.PASTRY, roleId: R.STAFF },

    { id: 13, name: "Barman (Main Bar)", departmentId: D.BAR, roleId: R.STAFF },
    { id: 14, name: "Barman (Other Bars)", departmentId: D.BAR, roleId: R.STAFF },
    { id: 15, name: "F&B Manager", departmentId: D.BAR, roleId: R.MANAGER },
];

export async function seedPositions(prisma: PrismaClient) {
    for (const position of positions) {
        await prisma.position.upsert({
            where: { id: position.id },
            update: {
                name: position.name,
                departmentId: position.departmentId,
                roleId: position.roleId,
            },
            create: position,
        });
    }
}
