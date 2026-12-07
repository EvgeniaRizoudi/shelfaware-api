export class NamedDto {
  nameEn: string;
  nameEl: string;
}

export class StorageAreaItemDto {
  code: string;
  nameEn: string;
  nameEl: string;
  category: NamedDto;
  purchaseUnit: NamedDto;
  packageQuantity: number;
  unit: string;
  available: number;
  isLow: boolean;
}
