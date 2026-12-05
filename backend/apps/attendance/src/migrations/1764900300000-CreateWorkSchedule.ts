import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkSchedule1764900300000 implements MigrationInterface {
  name = 'CreateWorkSchedule1764900300000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE work_schedule (
        id TINYINT UNSIGNED NOT NULL,
        work_start_time TIME NOT NULL,
        late_tolerance_minutes SMALLINT UNSIGNED NOT NULL,
        work_days VARCHAR(20) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        CONSTRAINT chk_work_schedule_single_row CHECK (id = 1)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    // Default: Monday-Friday, start 09:00, no tolerance. Admin HRD can change it in the app.
    await queryRunner.query(
      `INSERT INTO work_schedule (id, work_start_time, late_tolerance_minutes, work_days, updated_at)
       VALUES (1, '09:00:00', 0, '1,2,3,4,5', UTC_TIMESTAMP(3))`,
    );
    await queryRunner.query(`
      CREATE TABLE holidays (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        date DATE NOT NULL,
        name VARCHAR(100) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_holidays_date (date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE holidays');
    await queryRunner.query('DROP TABLE work_schedule');
  }
}
