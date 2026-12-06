import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { ROLE_NAME } from '../../src/roles/role-names.js';

export const ROLE = {
    ADMIN: 1,
    STOREKEEPER: 2,
    MANAGER: 3,
    STAFF: 4,
} as const;

const roles = [
    { id: ROLE.ADMIN, name: ROLE_NAME.ADMIN },
    { id: ROLE.STOREKEEPER, name: ROLE_NAME.STOREKEEPER },
    { id: ROLE.MANAGER, name: ROLE_NAME.MANAGER },
    { id: ROLE.STAFF, name: ROLE_NAME.STAFF },
];

export async function seedRoles(prisma: PrismaClient) {
    for (const role of roles) {
        await prisma.role.upsert({
            where: { id: role.id },
            update: { name: role.name },
            create: role,
        });
    }
}
