import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';

/** Single-row table (id = 1) holding the company work schedule, managed by admin HRD. */
@Entity('work_schedule')
export class WorkSchedule {
  @PrimaryColumn({ type: 'tinyint', unsigned: true })
  id!: number;

  @Column({
    name: 'work_start_time',
    type: 'time',
    transformer: {
      to: (v: string) => `${v}:00`,
      from: (v: string) => v.slice(0, 5),
    },
  })
  workStartTime!: string;

  @Column({ name: 'late_tolerance_minutes', type: 'smallint', unsigned: true })
  lateToleranceMinutes!: number;

  @Column({
    name: 'work_days',
    type: 'varchar',
    length: 20,
    transformer: {
      to: (v: number[]) => [...v].sort().join(','),
      from: (v: string) => v.split(',').map(Number),
    },
  })
  workDays!: number[];

  @Column({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
}

@Entity('holidays')
export class Holiday {
  @PrimaryGeneratedColumn({ unsigned: true })
  id!: number;

  @Column({ type: 'date', unique: true })
  date!: string;

  @Column({ length: 100 })
  name!: string;
}
