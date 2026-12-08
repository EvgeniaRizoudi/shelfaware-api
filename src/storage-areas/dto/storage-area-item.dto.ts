export class NamedDto {
  nameEn: string;
  nameEl: string;
}

export class StorageAreaItemDto {
  code: string;
  nameEn: string;
  nameEl: string;
  category: NamedDto;
  subcategory: NamedDto;
  purchaseUnit: NamedDto;
  packageQuantity: number;
  unit: string;
  pieceWeight: number | null;
  available: number;
  isLow: boolean;
}
