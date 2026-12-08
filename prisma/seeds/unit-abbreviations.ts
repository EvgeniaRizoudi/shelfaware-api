import type { PrismaClient } from '../../src/generated/prisma/client.js';

const abbreviations: Record<string, [string, string]> = {
    Bag: ['bag', 'σακλ.'],
    'Bag-in-box': ['bib', 'ασκ.'],
    Bottle: ['btl', 'φιάλ.'],
    Box: ['box', 'κουτ.'],
    Bunch: ['bch', 'ματσ.'],
    Bucket: ['bkt', 'κουβ.'],
    Can: ['can', 'κονσ.'],
    Canister: ['cnst', 'δοχ.'],
    Carton: ['ctn', 'χαρτ.'],
    Case: ['cs', 'κιβ.'],
    Crate: ['crt', 'τελ.'],
    Jar: ['jar', 'βάζ.'],
    Keg: ['keg', 'βαρ.'],
    Pack: ['pk', 'συσκ.'],
    Piece: ['pc', 'τεμ.'],
    Roll: ['roll', 'ρολ.'],
    Sack: ['sk', 'σάκ.'],
    Tray: ['tray', 'δίσκ.'],
    Tub: ['tub', 'κάδ.'],
};

export async function seedUnitAbbreviations(prisma: PrismaClient) {
    for (const [nameEn, [shortEn, shortEl]] of Object.entries(abbreviations)) {
        await prisma.purchaseUnit.updateMany({ where: { nameEn }, data: { shortEn, shortEl } });
    }
}
