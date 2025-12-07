import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ElasticSlot } from './elastic-slot.entity';
import { SlotAllocation } from './slot-allocation.entity';

import { Appointment } from '../appointments/appointment.entity';

import { ElasticSlotsService } from './elastic-slots.service';
import { StreamAllocationService } from './stream-allocation.service';

import { ElasticSlotsController } from './elastic-slots.controller';
import { StreamAllocationsController } from './stream-allocations.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ElasticSlot,
      SlotAllocation,
      Appointment,
    ]),
  ],
  providers: [
    ElasticSlotsService,
    StreamAllocationService,
  ],
  controllers: [
    ElasticSlotsController,
    StreamAllocationsController,
  ],
  exports: [
    ElasticSlotsService,
    StreamAllocationService,
    TypeOrmModule,
  ],
})
export class ElasticModule {}

