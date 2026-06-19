import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { User } from './user/user.entity';
import { Doctor } from './doctor/doctor.entity';
import { Patient } from './patient/patient.entity';
import { VerificationToken } from './verification/verification.entity';
import { AuthModule } from './auth/auth.module';
import { VerificationModule } from './verification/verification.module';
import { DoctorModule } from './doctor/doctor.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { Appointment } from './appointments/appointment.entity';
import { ElasticModule } from './elastic/elastic.module';
import { SlotAllocation } from './elastic/slot-allocation.entity';
import { ElasticSlot } from './elastic/elastic-slot.entity';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT!, 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [User, Doctor, Patient, VerificationToken, Appointment, SlotAllocation, ElasticSlot],
      synchronize: true,
      logging: true,
    }),

    AuthModule,
    VerificationModule,
    DoctorModule,
    AppointmentsModule, 
    ElasticModule,
    DashboardModule,
  ],
})
export class AppModule {}
