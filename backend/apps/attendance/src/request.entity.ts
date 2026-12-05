import { LeaveType, RequestStatus, TimestampedEntity } from '@app/common';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Attendance } from './attendance.entity';

/** Columns shared by every request that admin HRD approves or rejects. */
export abstract class ReviewableRequest extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id!: number;

  /** References employee_db.employees.id (no cross-database FK). */
  @Column({ name: 'employee_id', unsigned: true })
  employeeId!: number;

  @Column({ length: 500 })
  reason!: string;

  @Column({
    type: 'enum',
    enum: RequestStatus,
    default: RequestStatus.PENDING,
  })
  status!: RequestStatus;

  @Column({ name: 'reviewed_by', type: 'int', unsigned: true, nullable: true })
  reviewedBy!: number | null;

  @Column({
    name: 'reviewed_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  reviewedAt!: Date | null;

  @Column({ name: 'review_note', type: 'varchar', length: 255, nullable: true })
  reviewNote!: string | null;
}

@Entity('leave_requests')
@Index('idx_leave_requests_employee_dates', [
  'employeeId',
  'startDate',
  'endDate',
])
export class LeaveRequest extends ReviewableRequest {
  @Column({ type: 'enum', enum: LeaveType })
  type!: LeaveType;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;
}

@Entity('attendance_corrections')
export class AttendanceCorrection extends ReviewableRequest {
  @Column({ name: 'attendance_id', unsigned: true })
  attendanceId!: number;

  @ManyToOne(() => Attendance, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attendance_id' })
  attendance?: Attendance;

  @Column({ name: 'requested_clock_out_at', type: 'datetime', precision: 3 })
  requestedClockOutAt!: Date;
}
