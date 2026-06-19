// src/dashboard/dashboard.controller.ts

import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('api/v1/dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
  ) {}

  @Get('patient/:id')
  async getPatientDashboard(
    @Param('id', ParseIntPipe) patientId: number,
  ) {
    return this.dashboardService.getPatientDashboard(
      patientId,
    );
  }
  @Get('doctor/:id')
async getDoctorDashboard(
  @Param('id', ParseIntPipe) doctorId: number,
) {
  return this.dashboardService.getDoctorDashboard(
    doctorId,
  );
}
}