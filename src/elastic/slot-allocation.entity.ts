import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { ElasticSlot } from './elastic-slot.entity';

@Entity('slot_allocation')
export class SlotAllocation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  elasticSlotId!: string;

  @ManyToOne(() => ElasticSlot, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'elasticSlotId' })
  elasticSlot!: ElasticSlot;

  // appointment id (uuid) - reference to appointment table
  @Column({ type: 'uuid' })
  appointmentId!: string;

  // allocated time for this appointment in timestamp with timezone
  @Column({ type: 'timestamp with time zone' })
  allocatedAt!: string;

  @Column({ type: 'int', nullable: true })
  position?: number; // 1-based order in the stream

  @CreateDateColumn()
  createdAt!: Date;
}
