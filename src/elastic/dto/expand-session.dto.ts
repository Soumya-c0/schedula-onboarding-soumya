import { IsInt, Min } from 'class-validator';

export class ExpandSessionDto {
  @IsInt()
  @Min(1)
  addCapacity!: number;
}
