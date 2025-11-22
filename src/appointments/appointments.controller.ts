import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UsePipes,
  ValidationPipe,
  Query,
  Patch,
  NotFoundException,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { SelectTimeDto } from './dto/select-time.dto';
import { ConfirmAppointmentDto } from './dto/confirm-appointment.dto';
import { GetAppointmentsFilterDto } from './dto/get-appointments-filter.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';

@Controller('api/v1')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post('select-time')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async selectTime(@Body() dto: SelectTimeDto) {
    return this.appointmentsService.selectTime(dto);
  }

  @Post('confirm')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async confirm(@Body() dto: ConfirmAppointmentDto) {
    return this.appointmentsService.confirmAppointment(dto);
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.appointmentsService.getById(id);
  }

  @Get('patients/:id/appointments')
  async getPatientAppointments(
    @Param('id') patientId: string,
    @Query() filterDto: GetAppointmentsFilterDto,
  ) {
    return this.appointmentsService.getAppointmentsForPatient(
    Number(patientId), 
    filterDto.filter,
  );
  }

  // PATCH /api/v1/appointments/:id/cancel
  @Patch('appointments/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelAppointment(
    @Param('id', ParseUUIDPipe) appointmentId: string,
    @Body() cancelDto: CancelAppointmentDto,
  ) {
    const updated = await this.appointmentsService.cancelAppointment(
      appointmentId,
      cancelDto.reason,
    );
    if (!updated) {
      throw new NotFoundException('Appointment not found');
    }
    return { message: 'Appointment cancelled', appointment: updated };
  }

  @Patch('appointments/:id/reschedule')
async reschedule(
  @Param('id', ParseUUIDPipe) appointmentId: string,
  @Body() dto: RescheduleAppointmentDto,
) {
  return this.appointmentsService.rescheduleAppointment(
    appointmentId,
    dto.userId,
    dto.newScheduledAt,
    dto.scheduleKind,
  );
}

}
