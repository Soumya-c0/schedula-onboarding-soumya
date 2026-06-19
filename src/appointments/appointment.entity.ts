import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { Doctor } from '../doctor/doctor.entity';
import { Patient } from '../patient/patient.entity';
import { User } from '../user/user.entity';

@Entity()
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // The patient who booked the appointment
  @ManyToOne(() => Patient, { nullable: true })
  @JoinColumn({ name: 'patientId' })
  patient?: Patient;

  @Column({ type: 'int', nullable: true })
  patientId?: number;

  // Linked user entity (required in your code)
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'uuid' })
  userId!: string;

  // Doctor for this appointment
  @ManyToOne(() => Doctor, { nullable: false })
  @JoinColumn({ name: 'doctorId' })
  doctor!: Doctor;

  @Column({ type: 'int' })
  doctorId!: number;

  // Final scheduled date+time
  @Column({ type: 'timestamp without time zone' })
  scheduledAt!: Date;

  // wave | stream
  @Column({ type: 'varchar' })
  scheduleKind!: string;

  // confirmed, cancelled, etc.
  @Column({ type: 'varchar', default: 'pending' })
status!:
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rescheduled'
  | 'no_show';

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: 'boolean', default: false })
  isCancelled!: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  endTime?: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  cancelledAt?: Date;

  @Column({ type: 'text', nullable: true })
  cancellationReason?: string;
}
