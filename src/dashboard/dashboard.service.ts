import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Appointment)
    private readonly apptRepo: Repository<Appointment>,
  ) {}

  async getPatientDashboard(patientId: number) {
    const appointments = await this.apptRepo.find({
      where: { patientId },
    });

    return {
      upcomingAppointments: appointments.filter(
        (a) =>
          a.status !== 'cancelled' &&
          a.scheduledAt > new Date(),
      ).length,

      completedAppointments: appointments.filter(
        (a) => a.status === 'completed',
      ).length,

      cancelledAppointments: appointments.filter(
        (a) => a.status === 'cancelled',
      ).length,
    };
  }
  async getDoctorDashboard(doctorId: number) {
  const appointments = await this.apptRepo.find({
    where: { doctorId },
  });

  const today = new Date();

  const startOfDay = new Date(today);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(today);
  endOfDay.setHours(23, 59, 59, 999);

  return {
    todayAppointments: appointments.filter(
      (a) =>
        a.scheduledAt >= startOfDay &&
        a.scheduledAt <= endOfDay &&
        a.status !== 'cancelled',
    ).length,

    pendingAppointments: appointments.filter(
      (a) => a.status === 'pending',
    ).length,

    completedAppointments: appointments.filter(
      (a) => a.status === 'completed',
    ).length,

    cancelledAppointments: appointments.filter(
      (a) => a.status === 'cancelled',
    ).length,
  };
}
}