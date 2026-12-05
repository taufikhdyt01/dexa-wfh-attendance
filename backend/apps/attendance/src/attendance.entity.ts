import { TimestampedEntity } from '@app/common';
import { Column, Entity, Index, PrimaryGeneratedColumn, Unique } from 'typeorm';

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

  @Column({ name: 'check_in_at', type: 'datetime', precision: 3 })
  checkInAt!: Date;

  @Column({ name: 'check_in_photo', length: 255 })
  checkInPhoto!: string;

  @Column({ name: 'check_out_at', type: 'datetime', precision: 3, nullable: true })
  checkOutAt!: Date | null;

  @Column({ name: 'check_out_photo', type: 'varchar', length: 255, nullable: true })
  checkOutPhoto!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notes!: string | null;
}
