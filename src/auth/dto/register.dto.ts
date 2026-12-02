import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'validation.email' })
  email: string;
  @MinLength(8, { message: 'validation.password.minLength' })
  password: string;
  @IsNotEmpty({ message: 'validation.required' })
  @IsString()
  name: string;
  @IsInt({ message: 'validation.invalid_selection' })
  roleId: number;
  @IsOptional()
  @IsInt({ message: 'validation.invalid_selection' })
  departmentId?: number;
  @IsInt({ message: 'validation.invalid_selection' })
  positionId: number;
}
