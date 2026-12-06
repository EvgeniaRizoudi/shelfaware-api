import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class UpdateUserDto {
  @IsNotEmpty({ message: 'validation.required' })
  @IsString()
  name: string;
  @IsEmail({}, { message: 'validation.email' })
  email: string;
  @IsInt({ message: 'validation.invalid_selection' })
  roleId: number;
  @IsOptional()
  @IsInt({ message: 'validation.invalid_selection' })
  departmentId?: number;
  @IsInt({ message: 'validation.invalid_selection' })
  positionId: number;
}
