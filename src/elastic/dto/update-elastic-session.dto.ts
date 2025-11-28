import { IsOptional, IsEnum, IsInt, Min, IsString } from 'class-validator';

export class UpdateElasticSessionDto {
  @IsOptional()
  @IsEnum(['wave', 'stream'])
  mode?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  slotDuration?: number;

  @IsOptional()
  @IsString()
  sessionStartTime?: string;   // “HH:MM”
}
