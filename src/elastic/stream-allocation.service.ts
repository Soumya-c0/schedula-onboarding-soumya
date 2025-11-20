import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ElasticSlot } from './elastic-slot.entity';
import { SlotAllocation } from './slot-allocation.entity';
import { Appointment } from '../appointments/appointment.entity';
import { Repository, DataSource } from 'typeorm';
import { Between, Not } from 'typeorm';

@Injectable()
export class StreamAllocationService {
  constructor(
    @InjectRepository(ElasticSlot) private readonly elasticRepo: Repository<ElasticSlot>,
    @InjectRepository(SlotAllocation) private readonly allocRepo: Repository<SlotAllocation>,
    @InjectRepository(Appointment) private readonly apptRepo: Repository<Appointment>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Allocate appointments for a doctor on a given date in stream mode.
   * Steps:
   *  - Load ElasticSlot for doctor/date and verify mode === 'stream'
   *  - Find non-cancelled appointments for that doctor on that date that do not already have an allocation
   *  - Assign times starting at sessionStartTime in increments of slotDuration until capacity or no more appts
   *  - Save allocations and update appointment.scheduledAt (inside transaction)
   */
  async allocateForDate(doctorId: number, date: string) {
    const slot = await this.elasticRepo.findOne({ where: { doctorId, date }});
    if (!slot) throw new BadRequestException('Elastic slot config not found for date');

    if (slot.mode !== 'stream') throw new BadRequestException('Elastic slot is not stream mode');

    if (!slot.sessionStartTime) throw new BadRequestException('sessionStartTime required for stream allocation');

    // compute day bounds (UTC-safe)
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const nextDay = new Date(startOfDay);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    // fetch appointments for the doctor on this date that are non-cancelled
    const appts = await this.apptRepo.find({
      where: {
        doctorId,
        scheduledAt: Between(startOfDay, nextDay),
        status: Not('cancelled'),
      },
      order: { createdAt: 'ASC' }, // FIFO; adjust if you have priority logic
    });

    // find already allocated appointment ids for this elastic slot (optional: we can also check by date)
    const existing = await this.allocRepo.find({ where: { elasticSlotId: slot.id } });
    const allocatedApptIds = new Set(existing.map(e => e.appointmentId));

    // filter unallocated appointments
    const unallocated = appts.filter(a => !allocatedApptIds.has(a.id));

    // capacity is limited by slot.capacity
    const availableSlots = slot.capacity - existing.length;
    if (availableSlots <= 0) {
      return { message: 'No available capacity', allocated: 0, alreadyAllocated: existing.length };
    }

    const toAllocate = unallocated.slice(0, availableSlots);

    // parse sessionStartTime (HH:mm) into Date base
    const [hh, mm] = (slot.sessionStartTime || '09:00').split(':').map(Number);
    const baseDate = new Date(`${date}T00:00:00.000Z`);
    baseDate.setUTCHours(hh, mm, 0, 0);

    // run within transaction
    return this.dataSource.transaction(async manager => {
      let position = existing.length + 1;
      const createdAllocs: SlotAllocation[] = [];

      for (let i = 0; i < toAllocate.length; i++) {
        const appt = toAllocate[i];
        // compute allocated time
        const allocatedAt = new Date(baseDate.getTime() + (position - 1) * slot.slotDuration * 60_000);

        const alloc = manager.create(SlotAllocation, {
          elasticSlotId: slot.id,
          appointmentId: appt.id,
          allocatedAt,
          position,
        } as Partial<SlotAllocation>);

        const saved = await manager.save(alloc);

        // Optionally update the appointment's scheduledAt (this is allowed — no schema change)
        appt.scheduledAt = allocatedAt;
        await manager.save(Appointment, appt);

        createdAllocs.push(saved);
        position++;
      }

      return { allocated: createdAllocs.length, created: createdAllocs, alreadyAllocated: existing.length };
    });
  }

  // optional: list allocations for doctor+date
  async getAllocationsForDate(doctorId: number, date: string) {
    const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });
    if (!slot) return [];
    return this.allocRepo.find({ where: { elasticSlotId: slot.id }, order: { position: 'ASC' }});
  }

  async allocateExtraForDate(doctorId: number, date: string, added: number) {
  const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });
  if (!slot) throw new BadRequestException('Slot missing');

  const startOfDay = new Date(`${date}T00:00:00`);
  const nextDay = new Date(startOfDay);
  nextDay.setDate(nextDay.getDate() + 1);

  // All non-cancelled appts
  const appts = await this.apptRepo.find({
    where: {
      doctorId,
      scheduledAt: Between(startOfDay, nextDay),
      status: Not('cancelled'),
    },
    order: { createdAt: 'ASC' },
  });

  // Already allocated
  const existing = await this.allocRepo.find({
    where: { elasticSlotId: slot.id },
    order: { position: 'ASC' },
  });

  const allocatedIds = new Set(existing.map(e => e.appointmentId));

  const unallocated = appts.filter(a => !allocatedIds.has(a.id));

  const toAllocate = unallocated.slice(0, added);

  if (toAllocate.length === 0)
    return { message: 'No new appointments to allocate', created: [] };

  const baseTime = new Date(`${date}T${slot.sessionStartTime}:00`);
  let lastPosition = existing.length;

  return this.dataSource.transaction(async manager => {
    const created = [];

    for (let i = 0; i < toAllocate.length; i++) {
      const position = lastPosition + 1;

      const allocatedAt = new Date(
        baseTime.getTime() + (position - 1) * slot.slotDuration * 60000,
      );

      const appt = toAllocate[i];

      const alloc = manager.create(SlotAllocation, {
        elasticSlotId: slot.id,
        appointmentId: appt.id,
        allocatedAt,
        position,
      });

      const saved = await manager.save(alloc);

      appt.scheduledAt = allocatedAt;
      await manager.save(appt);

      created.push(saved);
      lastPosition++;
    }

    return {
      added,
      created,
    };
  });
}

}
