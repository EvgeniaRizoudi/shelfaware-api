import { IsBoolean } from 'class-validator';

export class SetBoughtElsewhereDto {
  @IsBoolean()
  boughtElsewhere: boolean;
}
