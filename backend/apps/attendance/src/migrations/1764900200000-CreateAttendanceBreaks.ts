import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttendanceBreaks1764900200000 implements MigrationInterface {
  name = 'CreateAttendanceBreaks1764900200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE attendance_breaks (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        attendance_id INT UNSIGNED NOT NULL,
        started_at DATETIME(3) NOT NULL,
        ended_at DATETIME(3) NULL,
        PRIMARY KEY (id),
        KEY idx_attendance_breaks_attendance (attendance_id),
        CONSTRAINT fk_attendance_breaks_attendance FOREIGN KEY (attendance_id)
          REFERENCES attendances (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE attendance_breaks');
  }
}
