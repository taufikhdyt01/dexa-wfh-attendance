import { BeforeInsert, BeforeUpdate, Column } from 'typeorm';

/**
 * Timestamps are set by Node (stored as UTC) instead of MySQL defaults, so values
 * stay correct whatever time_zone the MySQL server runs in.
 */
export abstract class TimestampedEntity {
  @Column({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;

  @BeforeInsert()
  protected setCreatedAt() {
    this.createdAt = this.updatedAt = new Date();
  }

  @BeforeUpdate()
  protected setUpdatedAt() {
    this.updatedAt = new Date();
  }
}
