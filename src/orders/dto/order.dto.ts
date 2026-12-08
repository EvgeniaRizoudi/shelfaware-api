import { NamedDto } from '../../storage-areas/dto/storage-area-item.dto.js';
import { PlaceDto } from '../../places/place-area.dto.js';
import { PurchaseUnitDto } from './purchase-unit.dto.js';

export class OrderSummaryDto {
  id: number;
  type: string;
  status: string;
  createdAt: Date;
  requestedBy: string;
  department: string | null;
  place: PlaceDto | null;
  lineCount: number;
  canReceive: boolean;
  nextStatus: string | null;
  availableStatuses: string[];
}

export class OrderDetailLineDto {
  code: string;
  nameEn: string;
  nameEl: string;
  area: NamedDto;
  purchaseUnit: PurchaseUnitDto;
  packageQuantity: number;
  unit: string;
  quantity: number;
  receivedQuantity: number | null;
  boughtElsewhere: boolean;
}

export class OrderDetailDto extends OrderSummaryDto {
  lines: OrderDetailLineDto[];
  canEdit: boolean;
}
