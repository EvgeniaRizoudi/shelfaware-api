import { PurchaseUnitDto } from '../../orders/dto/purchase-unit.dto.js';

export class RunningLowNotificationDto {
  code: string;
  nameEn: string;
  nameEl: string;
  storageQuantity: number;
  purchaseUnit: PurchaseUnitDto;
  packageQuantity: number;
  unit: string;
  userName: string | null;
  createdAt: string;
}
