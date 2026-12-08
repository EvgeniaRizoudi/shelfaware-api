import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class ReceivedLineDto {
  @IsString()
  code: string;
  @IsInt({ message: 'validation.whole_number' })
  @Min(0, { message: 'validation.positive_number' })
  quantity: number;
}

export class SetOrderStatusDto {
  @IsString()
  status: string;
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ReceivedLineDto)
  received?: ReceivedLineDto[];
}
