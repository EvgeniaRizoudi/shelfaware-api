import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsInt,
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
}

export class SaveDeliveryDto {
  @IsInt()
  orderId: number;
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => DeliveryLineDto)
  lines: DeliveryLineDto[];
}
