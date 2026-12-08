import { NamedDto } from '../../storage-areas/dto/storage-area-item.dto.js';
import { PurchaseUnitDto } from './purchase-unit.dto.js';

export class OrderItemDto {
  code: string;
  nameEn: string;
  nameEl: string;
  category: NamedDto;
  subcategory: NamedDto;
  purchaseUnit: PurchaseUnitDto;
  packageQuantity: number;
  unit: string;
  available: number;
  isLow: boolean;
  quantity: number;
}
