import type { PrismaClient } from '../../src/generated/prisma/client.js';

const weekdays = [
    { id: 1, nameEn: 'Monday', nameEl: 'Δευτέρα' },
    { id: 2, nameEn: 'Tuesday', nameEl: 'Τρίτη' },
    { id: 3, nameEn: 'Wednesday', nameEl: 'Τετάρτη' },
    { id: 4, nameEn: 'Thursday', nameEl: 'Πέμπτη' },
    { id: 5, nameEn: 'Friday', nameEl: 'Παρασκευή' },
    { id: 6, nameEn: 'Saturday', nameEl: 'Σάββατο' },
    { id: 7, nameEn: 'Sunday', nameEl: 'Κυριακή' },
];

export async function seedWeekdays(prisma: PrismaClient) {
    for (const weekday of weekdays) {
        await prisma.weekday.upsert({
            where: { id: weekday.id },
            update: weekday,
            create: weekday,
        });
    }
}
