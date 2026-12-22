import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsDateString,
  IsInt,
  IsOptional,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class DeliveryLineDto {
  @IsString()
  @IsNotEmpty()
  barcode: string;
  @IsString()
  code: string;
  @IsNumber({}, { message: 'validation.positive_number' })
  @IsPositive({ message: 'validation.positive_number' })
  amount: number;
  @IsInt({ message: 'validation.whole_number' })
  @IsPositive({ message: 'validation.positive_number' })
  count: number;
  @IsOptional()
  @IsDateString({}, { message: 'validation.invalid_selection' })
  expiresOn?: string;
}

export class SaveDeliveryDto {
  @IsInt()
  orderId: number;
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => DeliveryLineDto)
  lines: DeliveryLineDto[];
}
