import { IsInt, Min } from 'class-validator';

export class ShrinkSessionDto {
  @IsInt()
  @Min(1)
  reduceCapacity!: number;
}
