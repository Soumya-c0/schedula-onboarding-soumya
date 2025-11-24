import { IsNotEmpty, IsUUID } from 'class-validator';

export class ConfirmAppointmentDto {
  @IsUUID()
  @IsNotEmpty()
  appointmentId!: string;

  @IsUUID()
  @IsNotEmpty()
  userId!: string;
}
