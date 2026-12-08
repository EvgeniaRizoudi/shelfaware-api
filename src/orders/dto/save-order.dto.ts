import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsInt,
  IsOptional,
  IsNotEmpty,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class OrderLineDto {
  @IsNotEmpty({ message: 'validation.required' })
  @IsString()
  code: string;
  @IsInt({ message: 'validation.whole_number' })
  @IsPositive({ message: 'validation.positive_number' })
  quantity: number;
  @IsOptional()
  @IsString()
  place?: string;
}

export class SaveOrderDto {
  @ArrayNotEmpty({ message: 'validation.required' })
  @ArrayUnique((line: OrderLineDto) => `${line.code} ${line.place}`)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines: OrderLineDto[];
}
