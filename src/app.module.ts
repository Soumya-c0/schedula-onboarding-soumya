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
import { AppointmentsModule } from './appointments/appointment.module';
import { Appointment } from './appointments/appointment.entity';
<<<<<<< Updated upstream
=======
import { ElasticSlot } from './elastic/elastic-slot.entity';
import { ElasticModule } from './elastic/elastic.module';
import { SlotAllocation } from './elastic/slot-allocation.entity'; 
>>>>>>> Stashed changes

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
<<<<<<< Updated upstream
      entities: [User, Doctor, Patient, VerificationToken, Appointment],
=======
      entities: [User, Doctor, Patient, VerificationToken, Appointment, ElasticSlot, SlotAllocation,],
>>>>>>> Stashed changes
      synchronize: true,
      logging: true,
    }),

    AuthModule,
    VerificationModule,
    DoctorModule,
    AppointmentsModule, 
  ],
})
export class AppModule {}
