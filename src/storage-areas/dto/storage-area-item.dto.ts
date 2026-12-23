export class NamedDto {
  nameEn: string;
  nameEl: string;
}

export class BatchDto {
  expiresOn: string | null;
  quantity: number;
  isExpired: boolean;
}

export class StorageAreaItemDto {
  code: string;
  nameEn: string;
  nameEl: string;
  category: NamedDto;
  subcategory: NamedDto;
  purchaseUnit: NamedDto;
  packageQuantity: number;
  packBarcode: string | null;
  unit: string;
  pieceWeight: number | null;
  available: number;
  isLow: boolean;
  batches: BatchDto[];
}
