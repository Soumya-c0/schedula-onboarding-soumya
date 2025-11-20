import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { SelectTimeDto } from './dto/select-time.dto';
import { ConfirmAppointmentDto } from './dto/confirm-appointment.dto';

@Controller('api/v1/appointments')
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
}
