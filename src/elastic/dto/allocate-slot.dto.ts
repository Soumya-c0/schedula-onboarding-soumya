import { IsOptional, IsDateString } from 'class-validator';

export class AllocateSlotDto {
  @IsOptional()
  @IsDateString()
  date?: string; // YYYY-MM-DD
}
