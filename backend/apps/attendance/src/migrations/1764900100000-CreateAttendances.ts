import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttendances1764900100000 implements MigrationInterface {
  name = 'CreateAttendances1764900100000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // employee_id points at employee_db.employees.id; cross-database FKs are avoided on purpose.
    await queryRunner.query(`
      CREATE TABLE attendances (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id INT UNSIGNED NOT NULL,
        attendance_date DATE NOT NULL,
        check_in_at DATETIME(3) NOT NULL,
        check_in_photo VARCHAR(255) NOT NULL,
        check_out_at DATETIME(3) NULL,
        check_out_photo VARCHAR(255) NULL,
        notes VARCHAR(255) NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_attendances_employee_date (employee_id, attendance_date),
        KEY idx_attendances_date (attendance_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE attendances');
  }
}
