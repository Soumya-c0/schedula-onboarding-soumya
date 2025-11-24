import { IsIn, IsOptional } from 'class-validator';

export class GetAppointmentsFilterDto {
  /**
   * filter = 'upcoming' | 'past' | 'cancelled'
   * optional; if not provided return all appointments for patient
   */
  @IsOptional()
  @IsIn(['upcoming', 'past', 'cancelled'])
  filter?: 'upcoming' | 'past' | 'cancelled';
}
