import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, LessThan, MoreThan } from 'typeorm';
import { Appointment } from './appointment.entity';
import { Doctor } from '../doctor/doctor.entity';
import { User } from '../user/user.entity';
import { SelectTimeDto } from './dto/select-time.dto';
import { ConfirmAppointmentDto } from './dto/confirm-appointment.dto';
import { parse } from 'date-fns';
import { NotFoundException } from '@nestjs/common/exceptions/not-found.exception';
import { SlotAllocation } from '../elastic/slot-allocation.entity';
import { ElasticSlotsService } from '../elastic/elastic-slots.service';

@Injectable()
export class AppointmentsService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(Appointment)
    private apptRepo: Repository<Appointment>,
    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(SlotAllocation)
    private readonly allocRepo: Repository<SlotAllocation>,

    private elasticService: ElasticSlotsService,
  ) {}

  private buildDateFromParts(dateStr: string, timeHHMM: string) {
    return parse(`${dateStr} ${timeHHMM}`, 'yyyy-MM-dd HH:mm', new Date());
  }

  private normalizeTime(t: string): string {
    return t.length === 8 ? t.slice(0, 5) : t;
  }

  // --------------------------------------------------------------------
  // 1️⃣ SELECT TIME → creates a PENDING appointment
  // --------------------------------------------------------------------
  async selectTime(payload: SelectTimeDto) {
    const { doctorId, userId, slotTime, date } = payload;

    // --- FIX #1: Convert doctorId safely ---
    const docIdNum = Number(doctorId);
    if (isNaN(docIdNum))
      throw new BadRequestException('doctorId must be a valid number');

    // --- fetch doctor ---
    const doctor = await this.doctorRepo.findOne({
      where: { id: docIdNum },
    });
    if (!doctor) throw new BadRequestException('Doctor not found');

    // --- fetch user ---
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (user.role !== 'patient')
      throw new BadRequestException('Only patients can book');

    // ----------------------------------------------------------------
    //  WAVE → book a specific slot
    // ----------------------------------------------------------------
    if (doctor.scheduleType === 'wave') {
      if (!slotTime)
        throw new BadRequestException('slotTime required for wave scheduling');

      const scheduledAt = this.buildDateFromParts(date, slotTime);

      // count confirmed already
      const confirmedCount = await this.apptRepo.count({
        where: {
          doctor: { id: doctor.id },
          scheduledAt,
          status: 'confirmed',
        },
      });

      if (confirmedCount >= doctor.capacityPerSlot)
        throw new ConflictException('Slot is full');

      const appt = this.apptRepo.create({
        doctor,
        user,
        scheduledAt,
        scheduleKind: 'wave',
        status: 'pending',
      });

      return await this.apptRepo.save(appt);
    }

    // ----------------------------------------------------------------
    // STREAM → auto-assign next available slot
    // ----------------------------------------------------------------
    if (doctor.scheduleType === 'stream') {
      const start = this.normalizeTime(doctor.consultStartTime);
      const end = this.normalizeTime(doctor.consultEndTime);

      const dayStart = this.buildDateFromParts(date, start);
      const dayEnd = this.buildDateFromParts(date, end);

      const confirmedAppointments = await this.apptRepo.find({
        where: {
          doctor: { id: doctor.id },
          status: 'confirmed',
        },
        order: { scheduledAt: 'ASC' },
      });

      const nextTime = new Date(
        dayStart.getTime() +
          confirmedAppointments.length * doctor.slotDuration * 60 * 1000,
      );

      if (nextTime > dayEnd)
        throw new ConflictException('No available time for this doctor');

      const appt = this.apptRepo.create({
        doctor,
        user,
        scheduledAt: nextTime,
        scheduleKind: 'stream',
        status: 'pending',
      });

      return await this.apptRepo.save(appt);
    }

    throw new BadRequestException('Unsupported scheduleType');
  }

  // --------------------------------------------------------------------
  // 2️⃣ CONFIRM APPOINTMENT (pending → confirmed)
  // --------------------------------------------------------------------
  async confirmAppointment(dto: ConfirmAppointmentDto) {
    const { appointmentId, userId } = dto;

    const appt = await this.apptRepo.findOne({
      where: { id: appointmentId },
      relations: ['doctor', 'user'],
    });

    if (!appt) throw new BadRequestException('Appointment not found');

    if (appt.user.id !== userId)
      throw new BadRequestException('Appointment does not belong to this user');

    if (appt.status !== 'pending')
      throw new BadRequestException('Already confirmed');

    appt.status = 'confirmed';
    return await this.apptRepo.save(appt);
  }
async completeAppointment(appointmentId: string) {
  const appt = await this.apptRepo.findOne({
    where: { id: appointmentId },
  });

  if (!appt) {
    throw new NotFoundException('Appointment not found');
  }

  if (appt.status !== 'confirmed') {
    throw new BadRequestException(
      'Only confirmed appointments can be completed',
    );
  }

  appt.status = 'completed';
  appt.endTime = new Date();

  return this.apptRepo.save(appt);
}
  // --------------------------------------------------------------------
  // 3️⃣ GET APPOINTMENT DETAILS
  // --------------------------------------------------------------------
  async getById(id: string) {
    const appt = await this.apptRepo.findOne({
      where: { id },
      relations: ['doctor', 'user'],
    });

    if (!appt) throw new BadRequestException('Appointment not found');

    return appt;
  }

  async getAppointmentsForPatient(
  patientId: number,
  filter?: 'upcoming' | 'past' | 'cancelled',
): Promise<Appointment[]> {
  const now = new Date();

  // Upcoming appointments
  if (filter === 'upcoming') {
    const appointments = await this.apptRepo.find({
      where: {
        patientId,
        scheduledAt: MoreThan(now),
      },
      order: { scheduledAt: 'ASC' },
    });

    return appointments.filter(
      (a) => a.status !== 'cancelled',
    );
  }

  // Past appointments
  if (filter === 'past') {
    const appointments = await this.apptRepo.find({
      where: {
        patientId,
        scheduledAt: LessThan(now),
      },
      order: { scheduledAt: 'DESC' },
    });

    return appointments.filter(
      (a) => a.status !== 'cancelled',
    );
  }

  // Cancelled appointments
  if (filter === 'cancelled') {
    return this.apptRepo.find({
      where: {
        patientId,
        status: 'cancelled',
      },
      order: { scheduledAt: 'DESC' },
    });
  }

  // All appointments
  return this.apptRepo.find({
    where: { patientId },
    order: { scheduledAt: 'DESC' },
  });
}

  /**
   * Cancel appointment by id: set status = 'cancelled', set cancelledAt and optionally store reason
   */
  async cancelAppointment(appointmentId: string, reason?: string): Promise<Appointment | null> {
    const appt = await this.apptRepo.findOne({ where: { id: appointmentId } });
    if (!appt) return null;

    appt.status = 'cancelled';
    appt.isCancelled = true;
    appt.cancelledAt = new Date();
    appt.cancellationReason = reason ?? undefined;

    return this.apptRepo.save(appt);
  }

  async rescheduleAppointment(
  appointmentId: string,
  userId: string,
  newScheduledAt: string,
  scheduleKind: 'wave' | 'stream',
) {
  const existing = await this.apptRepo.findOne({ where: { id: appointmentId } });

  if (!existing) {
    throw new NotFoundException('Appointment not found');
  }

  if (existing.userId !== userId) {
    throw new BadRequestException('User mismatch');
  }

  // 1. Free old slot allocation
  const oldAllocation = await this.allocRepo.findOne({
    where: { appointmentId: existing.id },
  });

  if (oldAllocation) {
    await this.allocRepo.remove(oldAllocation);
  }

  // 2. Run same logic used in "select-time"
 const dateStr = newScheduledAt.split('T')[0];   // extract YYYY-MM-DD

 let slotTime: string | undefined;

if (scheduleKind === 'wave') {
  slotTime = newScheduledAt.split('T')[1].slice(0,5); // "HH:MM"
}
const selectDto: any = {
  doctorId: existing.doctorId,
  userId: existing.userId,
  scheduleKind,
  date: dateStr,
  slotTime,
  scheduledAt: newScheduledAt,
};

  const newSlot = await this.selectTime(selectDto);

  // 3. Update appointment with new time
  existing.scheduledAt = new Date(newScheduledAt);
  const updated = await this.apptRepo.save(existing);

  return {
    message: 'Appointment rescheduled',
    appointment: updated,
    allocation: newSlot,
  };
}
async getAllAppointments() {
  return this.apptRepo.find({
    relations: ['doctor', 'user'],
    order: {
      scheduledAt: 'DESC',
    },
  });
}
}
