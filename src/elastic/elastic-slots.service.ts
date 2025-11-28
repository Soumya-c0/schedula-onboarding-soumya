import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ElasticSlot } from './elastic-slot.entity';
import { Repository } from 'typeorm';
import { CreateElasticSlotDto } from './dto/create-elastic-slot.dto';
import { Appointment } from '../appointments/appointment.entity';
import { Not, Between } from 'typeorm';
import { SlotAllocation } from './slot-allocation.entity';
import { StreamAllocationService } from './stream-allocation.service';
import { DataSource } from 'typeorm';

@Injectable()
export class ElasticSlotsService {
  constructor(
    @InjectRepository(ElasticSlot)
    private readonly elasticRepo: Repository<ElasticSlot>,

    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(SlotAllocation)
    private readonly allocRepo: Repository<SlotAllocation>,

    private readonly streamAllocationService: StreamAllocationService,
  ) {}

  // create or update (unique by doctorId + date)
  async upsertElasticSlot(
    doctorId: number,
    dto: CreateElasticSlotDto,
  ): Promise<ElasticSlot> {
    const { date } = dto;
    let slot = await this.elasticRepo.findOne({ where: { doctorId, date } });
    if (!slot) {
      slot = this.elasticRepo.create({
        doctorId,
        date,
        mode: dto.mode ?? 'wave',
        slotDuration: dto.slotDuration,
        capacity: dto.capacity,
        sessionStartTime: dto.sessionStartTime,
      });
    } else {
      slot.mode = dto.mode ?? slot.mode;
      slot.slotDuration = dto.slotDuration;
      slot.capacity = dto.capacity;
      slot.sessionStartTime = dto.sessionStartTime ?? slot.sessionStartTime;
    }
    return this.elasticRepo.save(slot);
  }

  // get slots info for doctor+date — includes currentBooked (count)
  async getSlotsForDoctor(doctorId: number, date: string) {
    // find an elastic config for that date
    const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });
    // compute counts: appointments with scheduledAt on that date
    const startOfDay = new Date(`${date}T00:00:00Z`);
    const nextDay = new Date(startOfDay);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const bookedCount = await this.appointmentRepo.count({
      where: {
        doctorId,
        scheduledAt: Between(startOfDay, nextDay),
        // only considered non-cancelled appointments
        status: Not('cancelled'),
      } as any, 
    });

    if (!slot) {
      // if no elastic configuration exists, return a default info
      return {
        doctorId,
        date,
        exists: false,
        mode: 'wave',
        slotDuration: 10,
        capacity: 0,
        currentBooked: bookedCount,
      };
    }

    return {
      ...slot,
      exists: true,
      currentBooked: bookedCount,
    };
  }

  async expandSession(doctorId: number, date: string, addCapacity: number) {
  const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });

  if (!slot) {
    throw new NotFoundException('Elastic slot config not found for this date');
  }

  // Only allow for wave mode
  if (slot.mode !== 'wave') {
    throw new BadRequestException('Expand session only allowed in wave mode');
  }

  slot.capacity += addCapacity;

  return this.elasticRepo.save(slot);
}

async expandStreamSession(doctorId: number, date: string, addCapacity: number) {
  const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });
  if (!slot) throw new NotFoundException('Elastic slot not found');

  if (slot.mode !== 'stream') {
    throw new BadRequestException('Expand only valid for stream mode');
  }

  slot.capacity += addCapacity;
  await this.elasticRepo.save(slot);

  return this.streamAllocationService.allocateExtraForDate(
    doctorId,
    date,
    addCapacity,
  );
}

async shrinkSession(doctorId: number, date: string, reduceCapacity: number) {
  const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });

  if (!slot) {
    throw new NotFoundException('Elastic slot config not found');
  }

  if (slot.mode !== 'wave') {
    throw new BadRequestException('Shrink only valid for wave mode');
  }

  // Count allocated appointments
  const existingAllocations = await this.allocRepo.count({
    where: { elasticSlotId: slot.id },
  });

  const newCapacity = slot.capacity - reduceCapacity;

  if (newCapacity < existingAllocations) {
    throw new BadRequestException(
      `Cannot shrink below already allocated appointments (${existingAllocations})`,
    );
  }

  slot.capacity = newCapacity;

  return this.elasticRepo.save(slot);
}

async shrinkStreamSession(
  doctorId: number,
  date: string,
  reduceCapacity: number,
) {
  const slot = await this.elasticRepo.findOne({ where: { doctorId, date } });

  if (!slot) {
    throw new NotFoundException('Elastic slot not found');
  }

  if (slot.mode !== 'stream') {
    throw new BadRequestException('Shrink is only valid for stream mode');
  }

  // Count existing allocations for stream mode
  const existingAllocationsCount = await this.allocRepo.count({
    where: { elasticSlotId: slot.id },
  });

  const newCapacity = slot.capacity - reduceCapacity;

  if (newCapacity < existingAllocationsCount) {
    throw new BadRequestException(
      `Cannot shrink below allocated appointments (${existingAllocationsCount})`,
    );
  }

  slot.capacity = newCapacity;
  return this.elasticRepo.save(slot);
}


}
