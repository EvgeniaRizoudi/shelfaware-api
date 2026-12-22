import { PurchaseUnitDto } from '../../orders/dto/purchase-unit.dto.js';
import { NamedDto } from '../../storage-areas/dto/storage-area-item.dto.js';

export class ProductDto {
  code: string;
  nameEn: string;
  nameEl: string;
  brand: string;
  category: NamedDto;
  subcategory: NamedDto;
  purchaseUnit: PurchaseUnitDto;
  packageQuantity: number;
  unit: string;
  // null when the product does not expire
  shelfLifeDays: number | null;
}

export class ScannedBarcodeDto {
  amount: number;
  product: ProductDto;
}

export class ChoiceDto {
  code: string;
  nameEn: string;
  nameEl: string;
}

export class CategoryChoiceDto extends ChoiceDto {
  subcategories: ChoiceDto[];
}

export class ProductOptionsDto {
  categories: CategoryChoiceDto[];
  areas: ChoiceDto[];
  brands: ChoiceDto[];
  purchaseUnits: ChoiceDto[];
  units: ChoiceDto[];
}
