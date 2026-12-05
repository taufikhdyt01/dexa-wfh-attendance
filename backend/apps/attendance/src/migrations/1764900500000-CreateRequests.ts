import { MigrationInterface, QueryRunner } from 'typeorm';

const REVIEW_COLUMNS = `
  reason VARCHAR(500) NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  reviewed_by INT UNSIGNED NULL,
  reviewed_at DATETIME(3) NULL,
  review_note VARCHAR(255) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL`;

/** Leave requests and forgotten clock-out corrections, both reviewed by admin HRD. */
export class CreateRequests1764900500000 implements MigrationInterface {
  name = 'CreateRequests1764900500000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // employee_id / reviewed_by point at employee_db.employees.id; no cross-database FK.
    await queryRunner.query(`
      CREATE TABLE leave_requests (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id INT UNSIGNED NOT NULL,
        type ENUM('ANNUAL', 'SICK', 'PERMISSION') NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        ${REVIEW_COLUMNS},
        PRIMARY KEY (id),
        KEY idx_leave_requests_employee_dates (employee_id, start_date, end_date),
        KEY idx_leave_requests_status (status),
        CONSTRAINT chk_leave_requests_dates CHECK (end_date >= start_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE attendance_corrections (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        attendance_id INT UNSIGNED NOT NULL,
        employee_id INT UNSIGNED NOT NULL,
        requested_clock_out_at DATETIME(3) NOT NULL,
        ${REVIEW_COLUMNS},
        PRIMARY KEY (id),
        KEY idx_attendance_corrections_status (status),
        CONSTRAINT fk_attendance_corrections_attendance FOREIGN KEY (attendance_id)
          REFERENCES attendances (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE attendance_corrections');
    await queryRunner.query('DROP TABLE leave_requests');
  }
}
