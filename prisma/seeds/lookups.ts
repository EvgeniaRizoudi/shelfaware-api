import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { readSheet } from './inventory-file.js';

const SKIPPED_STORAGE_CODES = ['CHILL'];

const dairyDeliFridge = {
    code: 'DELI',
    nameEn: 'Dairy & deli fridge',
    nameEl: 'Ψυγείο γαλακτοκομικών και αλλαντικών',
    generalEn: 'Fridge',
    generalEl: 'Ψυγείο',
    temperatureGuidance: '0-4°C',
    status: 'Confirmed',
};

const temperatureByStorageCode: Record<string, string> = {
    DRY: '10-21°C, humidity under 60%',
    BEV: '10-21°C, humidity under 60%',
    VEG: '1-4°C',
    THAW: '≤4°C',
    POUL: '0-4°C',
    BAKE: '≤-18°C',
    FZ1: '≤-18°C',
    FZ2: '≤-18°C',
    ICE: '≤-18°C',
    CLEAN: 'Per label / SDS',
    SAFE: 'Per SDS',
};

const extraPurchaseUnits = [{ nameEn: 'Bucket', nameEl: 'Κουβάς' }];

export async function seedUnits(prisma: PrismaClient) {
    for (const row of await readSheet('Measurement Units')) {
        const data = {
            nameEn: row['Unit EN'],
            nameEl: row['Unit EL'],
            dimension: row['Dimension'],
            factorToBase: Number(row['Factor to base unit']),
            baseUnit: row['Base unit'],
        };
        await prisma.unit.upsert({
            where: { code: row['unit_code'] },
            update: data,
            create: { code: row['unit_code'], ...data },
        });
    }
}

export async function seedPurchaseUnits(prisma: PrismaClient) {
    const fromFile = (await readSheet('Purchase Units')).map((row) => ({
        nameEn: row['Purchase unit EN'],
        nameEl: row['Purchase unit EL'],
    }));

    for (const { nameEn, nameEl } of [...fromFile, ...extraPurchaseUnits]) {
        await prisma.purchaseUnit.upsert({
            where: { nameEn },
            update: { nameEl },
            create: { nameEn, nameEl },
        });
    }
}

export async function seedStorageLocations(prisma: PrismaClient) {
    const fromFile = (await readSheet('Storage Locations'))
        .filter((row) => !SKIPPED_STORAGE_CODES.includes(row['storage_id']))
        .map((row) => ({
            code: row['storage_id'],
            nameEn: row['Specific storage EN'],
            nameEl: row['Specific storage EL'],
            generalEn: row['General EN'],
            generalEl: row['General EL'],
            temperatureGuidance: temperatureByStorageCode[row['storage_id']] ?? row['Temperature guidance'],
            status: row['Status'],
        }));

    for (const { code, ...data } of [...fromFile, dairyDeliFridge]) {
        await prisma.storageLocation.upsert({
            where: { code },
            update: data,
            create: { code, ...data },
        });
    }
}

export async function seedBrands(prisma: PrismaClient) {
    for (const row of await readSheet('Brands & Producers')) {
        const data = {
            nameEn: row['Brand / producer EN'],
            nameEl: row['Brand / producer EL'],
            verification: row['Verification'],
        };
        await prisma.brand.upsert({
            where: { code: row['brand_id'] },
            update: data,
            create: { code: row['brand_id'], ...data },
        });
    }
}
