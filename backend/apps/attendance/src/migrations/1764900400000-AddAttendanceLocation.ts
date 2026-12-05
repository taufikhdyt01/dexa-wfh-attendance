import { MigrationInterface, QueryRunner } from 'typeorm';

/** Optional browser geolocation captured at clock-in and clock-out. */
export class AddAttendanceLocation1764900400000 implements MigrationInterface {
  name = 'AddAttendanceLocation1764900400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE attendances
        ADD COLUMN clock_in_latitude DECIMAL(9,6) NULL AFTER notes,
        ADD COLUMN clock_in_longitude DECIMAL(9,6) NULL AFTER clock_in_latitude,
        ADD COLUMN clock_in_accuracy INT UNSIGNED NULL AFTER clock_in_longitude,
        ADD COLUMN clock_out_latitude DECIMAL(9,6) NULL AFTER clock_in_accuracy,
        ADD COLUMN clock_out_longitude DECIMAL(9,6) NULL AFTER clock_out_latitude,
        ADD COLUMN clock_out_accuracy INT UNSIGNED NULL AFTER clock_out_longitude
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE attendances
        DROP COLUMN clock_in_latitude, DROP COLUMN clock_in_longitude, DROP COLUMN clock_in_accuracy,
        DROP COLUMN clock_out_latitude, DROP COLUMN clock_out_longitude, DROP COLUMN clock_out_accuracy
    `);
  }
}
