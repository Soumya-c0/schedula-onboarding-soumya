import { Controller, Post, Body, Get, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { SelectTimeDto } from './dto/select-time.dto';

@Controller('api/v1/appointments')
export class AppointmentsController {
  constructor(private readonly apptService: AppointmentsService) {}

  @Post('select-time')
  @UsePipes(new ValidationPipe({ transform: true }))
  async selectTime(@Body() body: SelectTimeDto & { date: string }) {
    return this.apptService.selectTime(body);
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
}
