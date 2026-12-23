import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import type { Measure } from '../take-rules.js';

export class TakeLineDto {
  @IsNotEmpty({ message: 'validation.required' })
  @IsString()
  code: string;
  @IsPositive({ message: 'validation.positive_number' })
  amount: number;
  @IsIn(['unit', 'pieces'], { message: 'validation.invalid_selection' })
  measure: Measure;
  @IsOptional()
  @IsString()
  place?: string;
  @IsOptional()
  @IsDateString({}, { message: 'validation.invalid_date' })
  expiresOn?: string;
}

export class ScannedTakeDto {
  code: string;
  amount: number;
  areaCode: string;
}

export class CreateTakeDto {
  @ArrayNotEmpty({ message: 'validation.required' })
  @ValidateNested({ each: true })
  @Type(() => TakeLineDto)
  lines: TakeLineDto[];
}
