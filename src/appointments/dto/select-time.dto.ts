import { IsNotEmpty, IsString, IsUUID, IsDateString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class SelectTimeDto {
  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  doctorId!: number;

  @IsNotEmpty()
  @IsUUID()
  userId!: string;

  @IsNotEmpty()
  @IsDateString()
  date!: string;

  @IsString()
  slotTime?: string;
}
