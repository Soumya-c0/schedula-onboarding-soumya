import { IsInt, Min } from 'class-validator';

export class ShrinkStreamDto {
  @IsInt()
  @Min(1)
  reduceCapacity!: number;
}
