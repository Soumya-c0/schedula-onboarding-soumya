import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from './appointment.entity';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { Doctor } from '../doctor/doctor.entity';
import { Patient } from '../patient/patient.entity';
import { User } from '../user/user.entity';
import { SlotAllocation } from '../elastic/slot-allocation.entity';
import { ElasticModule } from '../elastic/elastic.module';

@Module({
  imports: [TypeOrmModule.forFeature([Appointment, Doctor, Patient, User, ]), ElasticModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
