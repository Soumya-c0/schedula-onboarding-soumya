import { IsNotEmpty, IsUUID, IsDateString } from 'class-validator';

export class RescheduleAppointmentDto {
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @IsNotEmpty()
  @IsDateString()
  newScheduledAt!: string;

  @IsNotEmpty()
  scheduleKind!: 'wave' | 'stream';   
}
