import { TimestampedEntity } from '@app/common';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('attendances')
@Unique('uq_attendances_employee_date', ['employeeId', 'attendanceDate'])
export class Attendance extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id!: number;

  /** References employee_db.employees.id; no FK because each service owns its own database. */
  @Column({ name: 'employee_id', unsigned: true })
  employeeId!: number;

  /** Calendar day in APP_TIMEZONE, YYYY-MM-DD */
  @Index('idx_attendances_date')
  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate!: string;

  @Column({ name: 'clock_in_at', type: 'datetime', precision: 3 })
  clockInAt!: Date;

  @Column({ name: 'clock_in_photo', length: 255 })
  clockInPhoto!: string;

  /** Evaluated against the work schedule at clock-in, so later schedule changes keep history intact. */
  @Column({ name: 'is_late', default: false })
  isLate!: boolean;

  @Column({
    name: 'clock_out_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  clockOutAt!: Date | null;

  @Column({
    name: 'clock_out_photo',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  clockOutPhoto!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notes!: string | null;

  @Column(coordinate('clock_in_latitude'))
  clockInLatitude!: number | null;

  @Column(coordinate('clock_in_longitude'))
  clockInLongitude!: number | null;

  @Column({
    name: 'clock_in_accuracy',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  clockInAccuracy!: number | null;

  @Column(coordinate('clock_out_latitude'))
  clockOutLatitude!: number | null;

  @Column(coordinate('clock_out_longitude'))
  clockOutLongitude!: number | null;

  @Column({
    name: 'clock_out_accuracy',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  clockOutAccuracy!: number | null;

  @OneToMany(() => AttendanceBreak, (b) => b.attendance)
  breaks!: AttendanceBreak[];
}

/** DECIMAL(9,6) column; mysql2 returns DECIMAL as a string, so convert it back to a number. */
function coordinate(name: string) {
  return {
    name,
    type: 'decimal' as const,
    precision: 9,
    scale: 6,
    nullable: true,
    transformer: {
      to: (v: number | null | undefined) => v,
      from: (v: string | null) => (v === null ? null : Number(v)),
    },
  };
}

@Entity('attendance_breaks')
export class AttendanceBreak {
  @PrimaryGeneratedColumn({ unsigned: true })
  id!: number;

  @Column({ name: 'attendance_id', unsigned: true })
  attendanceId!: number;

  @ManyToOne(() => Attendance, (a) => a.breaks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attendance_id' })
  attendance?: Attendance;

  @Column({ name: 'started_at', type: 'datetime', precision: 3 })
  startedAt!: Date;

  @Column({ name: 'ended_at', type: 'datetime', precision: 3, nullable: true })
  endedAt!: Date | null;
}
