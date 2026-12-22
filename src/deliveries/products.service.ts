import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { shelfLifeDays } from '../batches/shelf-life.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { nextCode } from './delivery-rules.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import {
  ProductDto,
  ProductOptionsDto,
  ScannedBarcodeDto,
} from './dto/product.dto.js';

const NAMES = { nameEn: true, nameEl: true } as const;

const productSelect = {
  code: true,
  packageQuantity: true,
  brand: { select: { nameEn: true } },
  purchaseUnit: {
    select: { nameEn: true, nameEl: true, shortEn: true, shortEl: true },
  },
  unit: { select: { code: true } },
  item: {
    select: {
      ...NAMES,
      hasExpiryTracking: true,
      category: { select: NAMES },
      subcategory: { select: NAMES },
    },
  },
} satisfies Prisma.ItemVariantSelect;

type Variant = Prisma.ItemVariantGetPayload<{ select: typeof productSelect }>;

function toProduct(variant: Variant): ProductDto {
  return {
    code: variant.code,
    nameEn: variant.item.nameEn,
    nameEl: variant.item.nameEl,
    brand: variant.brand.nameEn,
    category: variant.item.category,
    subcategory: variant.item.subcategory,
    purchaseUnit: variant.purchaseUnit,
    packageQuantity: Number(variant.packageQuantity),
    unit: variant.unit.code,
    shelfLifeDays: variant.item.hasExpiryTracking
      ? shelfLifeDays({
          category: variant.item.category.nameEn,
          subcategory: variant.item.subcategory.nameEn,
        })
      : null,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ProductDto[]> {
    const variants = await this.prisma.itemVariant.findMany({
      orderBy: [{ item: { nameEn: 'asc' } }, { code: 'asc' }],
      select: productSelect,
    });
    return variants.map(toProduct);
  }

  async findByBarcode(code: string): Promise<ScannedBarcodeDto> {
    const barcode = await this.prisma.barcode.findUnique({
      where: { code },
      select: { amount: true, itemVariant: { select: productSelect } },
    });
    if (!barcode) {
      throw new NotFoundException();
    }
    return {
      amount: Number(barcode.amount),
      product: toProduct(barcode.itemVariant),
    };
  }

  async findOptions(): Promise<ProductOptionsDto> {
    const choice = { code: true, ...NAMES } as const;
    const [categories, areas, brands, purchaseUnits, units] = await Promise.all(
      [
        this.prisma.category.findMany({
          orderBy: { nameEn: 'asc' },
          select: {
            ...choice,
            subcategories: { orderBy: { nameEn: 'asc' }, select: choice },
          },
        }),
        this.prisma.storageLocation.findMany({
          orderBy: { id: 'asc' },
          select: choice,
        }),
        this.prisma.brand.findMany({
          orderBy: { nameEn: 'asc' },
          select: choice,
        }),
        this.prisma.purchaseUnit.findMany({
          orderBy: { nameEn: 'asc' },
          select: NAMES,
        }),
        this.prisma.unit.findMany({
          orderBy: { id: 'asc' },
          select: choice,
        }),
      ],
    );
    return {
      categories,
      areas,
      brands,
      // purchase units have no code, their English name is unique
      purchaseUnits: purchaseUnits.map((unit) => ({
        code: unit.nameEn,
        ...unit,
      })),
      units,
    };
  }

  async create(dto: CreateProductDto): Promise<ProductDto> {
    const [subcategory, area, purchaseUnit, unit] = await Promise.all([
      this.prisma.subcategory.findUnique({ where: { code: dto.subcategory } }),
      this.prisma.storageLocation.findUnique({ where: { code: dto.area } }),
      this.prisma.purchaseUnit.findUnique({
        where: { nameEn: dto.purchaseUnit },
      }),
      this.prisma.unit.findUnique({ where: { code: dto.unit } }),
    ]);
    if (!subcategory) return this.reject('subcategory');
    if (!area) return this.reject('area');
    if (!purchaseUnit) return this.reject('purchaseUnit');
    if (!unit) return this.reject('unit');

    // the kind (food, beverage...) follows the products already in this subcategory
    const [kind] = await this.prisma.item.groupBy({
      by: ['itemTypeId'],
      where: { subcategoryId: subcategory.id },
      _count: { itemTypeId: true },
      orderBy: { _count: { itemTypeId: 'desc' } },
      take: 1,
    });
    if (!kind) return this.reject('subcategory');

    const expiring = await this.prisma.item.count({
      where: { subcategoryId: subcategory.id, hasExpiryTracking: true },
    });

    const nameEl = dto.nameEl.trim();
    const variant = await this.prisma.$transaction(async (tx) => {
      const brandId = await this.findBrandId(tx, dto);
      const lastItem = await tx.item.findFirst({ orderBy: { code: 'desc' } });
      const lastVariant = await tx.itemVariant.findFirst({
        orderBy: { code: 'desc' },
      });
      const item = await tx.item.create({
        data: {
          code: nextCode('I', lastItem?.code),
          nameEl,
          nameEn: dto.nameEn?.trim() || nameEl,
          categoryId: subcategory.categoryId,
          subcategoryId: subcategory.id,
          itemTypeId: kind.itemTypeId,
          defaultStorageId: area.id,
          allergenHints: '',
          dietaryHint: '',
          isPerishable: false,
          hasExpiryTracking: expiring > 0,
          hasBatchTracking: false,
        },
      });
      return tx.itemVariant.create({
        data: {
          code: nextCode('V', lastVariant?.code),
          itemId: item.id,
          brandId,
          purchaseUnitId: purchaseUnit.id,
          packageQuantity: dto.packageQuantity,
          unitId: unit.id,
          estimatedCost: 0,
          priceBasis: '',
          reorderPoint: dto.lowStockLimit,
        },
        select: productSelect,
      });
    });
    return toProduct(variant);
  }

  private async findBrandId(
    tx: Prisma.TransactionClient,
    dto: CreateProductDto,
  ) {
    const name = dto.newBrand?.trim();
    const brand = await tx.brand.findFirst({
      where: name
        ? { nameEn: { equals: name, mode: 'insensitive' } }
        : { code: dto.brand ?? '' },
    });
    if (brand) return brand.id;
    if (!name) return this.reject('brand');

    const last = await tx.brand.findFirst({ orderBy: { code: 'desc' } });
    const created = await tx.brand.create({
      data: {
        code: nextCode('B', last?.code),
        nameEn: name,
        nameEl: name,
        verification: '',
      },
    });
    return created.id;
  }

  private reject(field: string): never {
    throw new UnprocessableEntityException({
      message: 'Validation failed',
      errors: { [field]: ['validation.invalid_selection'] },
    });
  }
}
