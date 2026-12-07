import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { readSheet } from './inventory-file.js';

const PLACEHOLDER_STORAGE_CODE = 'CHILL';

const storageCodeByCategoryCode: Record<string, string> = {
    C005: 'DELI',
    C006: 'DELI',
    C007: 'DELI',
    C008: 'DELI',
    C022: 'DELI',
    C047: 'DELI',
    C101: 'DELI',
    C009: 'THAW',
    C011: 'THAW',
    C013: 'THAW',
    C017: 'THAW',
    C019: 'THAW',
    C021: 'FZ1',
    C104: 'BAKE',
};

const itemTypeNameEl: Record<string, string> = {
    Food: 'Τρόφιμα',
    Beverage: 'Ποτά',
    Equipment: 'Εξοπλισμός',
    Consumable: 'Αναλώσημα',
    Chemical: 'Χημικά',
};

const OUTDATED_CHILL_NOTE = 'Confirm dedicated compatible chilled location; not defrosting fridge.';

const toBoolean = (value: string) => value === 'Yes';
const toOptionalNumber = (value: string) => (value === '' ? null : Number(value));

export async function seedCategories(prisma: PrismaClient) {
    for (const row of await readSheet('Categories')) {
        const data = { nameEn: row['Category EN'], nameEl: row['Category EL'] };
        await prisma.category.upsert({
            where: { code: row['category_id'] },
            update: data,
            create: { code: row['category_id'], ...data },
        });
    }
}

export async function seedSubcategories(prisma: PrismaClient) {
    const categories = await prisma.category.findMany();
    const categoryIdByCode = new Map(categories.map((c) => [c.code, c.id]));

    for (const row of await readSheet('Subcategories')) {
        const data = {
            nameEn: row['Subcategory EN'],
            nameEl: row['Subcategory EL'],
            categoryId: categoryIdByCode.get(row['category_id'])!,
        };
        await prisma.subcategory.upsert({
            where: { code: row['subcategory_id'] },
            update: data,
            create: { code: row['subcategory_id'], ...data },
        });
    }
}

export async function seedItems(prisma: PrismaClient) {
    const rows = await readSheet('Inventory Items');

    for (const nameEn of new Set(rows.map((row) => row['Item type']))) {
        const nameEl = itemTypeNameEl[nameEn];
        if (!nameEl) throw new Error(`No Greek name for item type ${nameEn}`);
        await prisma.itemType.upsert({ where: { nameEn }, update: { nameEl }, create: { nameEn, nameEl } });
    }

    const idByCode = async (list: Promise<{ code: string; id: number }[]>) =>
        new Map((await list).map((entry) => [entry.code, entry.id]));
    const categoryIds = await idByCode(prisma.category.findMany());
    const subcategoryIds = await idByCode(prisma.subcategory.findMany());
    const storageIds = await idByCode(prisma.storageLocation.findMany());
    const itemTypeIds = new Map((await prisma.itemType.findMany()).map((t) => [t.nameEn, t.id]));

    for (const row of rows) {
        const storageCode =
            row['default_storage_id'] === PLACEHOLDER_STORAGE_CODE
                ? storageCodeByCategoryCode[row['category_id']]
                : row['default_storage_id'];
        if (!storageCode) throw new Error(`No storage room for item ${row['item_id']}`);

        const data = {
            nameEn: row['Item EN'],
            nameEl: row['Item EL'],
            categoryId: categoryIds.get(row['category_id'])!,
            subcategoryId: subcategoryIds.get(row['subcategory_id'])!,
            itemTypeId: itemTypeIds.get(row['Item type'])!,
            defaultStorageId: storageIds.get(storageCode)!,
            allergenHints: row['Allergen hints (verify)'],
            dietaryHint: row['Dietary hint (verify)'],
            isPerishable: toBoolean(row['Perishable']),
            hasExpiryTracking: toBoolean(row['Expiry tracking']),
            hasBatchTracking: toBoolean(row['Batch tracking']),
            storageNote:
                row['default_storage_id'] === PLACEHOLDER_STORAGE_CODE && row['Storage note'] === OUTDATED_CHILL_NOTE
                    ? null
                    : row['Storage note'],
        };
        await prisma.item.upsert({
            where: { code: row['item_id'] },
            update: data,
            create: { code: row['item_id'], ...data },
        });
    }
}

export async function seedItemVariants(prisma: PrismaClient) {
    const idByCode = async (list: Promise<{ code: string; id: number }[]>) =>
        new Map((await list).map((entry) => [entry.code, entry.id]));
    const itemIds = await idByCode(prisma.item.findMany());
    const brandIds = await idByCode(prisma.brand.findMany());
    const unitIds = await idByCode(prisma.unit.findMany());
    const purchaseUnitIds = new Map((await prisma.purchaseUnit.findMany()).map((u) => [u.nameEn, u.id]));

    for (const row of await readSheet('Item Variants')) {
        const data = {
            itemId: itemIds.get(row['item_id'])!,
            brandId: brandIds.get(row['brand_id'])!,
            purchaseUnitId: purchaseUnitIds.get(row['Purchase unit'])!,
            packageQuantity: row['Package quantity'],
            unitId: unitIds.get(row['Quantity unit'])!,
            estimatedCost: row['Est. purchase cost EUR ex VAT'],
            priceBasis: row['Price basis'],
            minStock: toOptionalNumber(row['Min stock (purchase units)']) ?? undefined,
            reorderPoint: toOptionalNumber(row['Reorder point (purchase units)']) ?? undefined,
        };
        await prisma.itemVariant.upsert({
            where: { code: row['variant_id'] },
            update: data,
            create: { code: row['variant_id'], ...data },
        });
    }
}
