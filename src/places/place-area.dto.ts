import { StorageAreaDto } from '../storage-areas/dto/storage-area.dto.js';

export class PlaceDto {
  code: string;
  nameEn: string;
  nameEl: string;
}

export class PlaceAreaDto extends StorageAreaDto {
  places: PlaceDto[];
}
