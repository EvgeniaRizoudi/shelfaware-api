import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty({ message: 'validation.required' })
  nameEl: string;
  @IsOptional()
  @IsString()
  nameEn?: string;
  @IsString()
  subcategory: string;
  @IsString()
  area: string;
  @ValidateIf((dto: CreateProductDto) => !dto.newBrand)
  @IsString({ message: 'validation.required' })
  brand?: string;
  @IsOptional()
  @IsString()
  newBrand?: string;
  @IsString()
  purchaseUnit: string;
  @IsNumber({}, { message: 'validation.positive_number' })
  @IsPositive({ message: 'validation.positive_number' })
  packageQuantity: number;
  @IsString()
  unit: string;
  @IsOptional()
  @IsNumber({}, { message: 'validation.positive_number' })
  @Min(0, { message: 'validation.positive_number' })
  lowStockLimit?: number;
}
