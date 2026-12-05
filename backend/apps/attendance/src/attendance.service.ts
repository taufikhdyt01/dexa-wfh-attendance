import { AttendanceView, env, ListAttendanceQueryDto, Paginated, rpcError } from '@app/common';
import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, IsNull, LessThanOrEqual, MoreThanOrEqual, QueryFailedError, Repository } from 'typeorm';
import { Attendance } from './attendance.entity';

export interface CheckInPayload {
  employeeId: number;
  photo: string;
  notes?: string;
}

export type CheckOutPayload = Omit<CheckInPayload, 'notes'>;

const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: env('APP_TIMEZONE', 'Asia/Jakarta') });

/** Today's calendar date (YYYY-MM-DD) in the company's time zone, taken from the server clock. */
export function today(now = new Date()): string {
  return dayFormatter.format(now);
}

@Injectable()
export class AttendanceService {
  constructor(@InjectRepository(Attendance) private readonly attendances: Repository<Attendance>) {}

  async checkIn({ employeeId, photo, notes }: CheckInPayload): Promise<AttendanceView> {
    const now = new Date();
    try {
      return await this.attendances.save(
        this.attendances.create({
          employeeId,
          attendanceDate: today(now),
          checkInAt: now,
          checkInPhoto: photo,
          notes: notes?.trim() || null,
        }),
      );
    } catch (err) {
      if (isDuplicateKey(err)) throw rpcError(HttpStatus.CONFLICT, 'You have already checked in today');
      throw err;
    }
  }

  async checkOut({ employeeId, photo }: CheckOutPayload): Promise<AttendanceView> {
    const attendance = await this.attendances.findOneBy({ employeeId, attendanceDate: today() });
    if (!attendance) throw rpcError(HttpStatus.BAD_REQUEST, 'You have not checked in today');

    // Conditional update so two concurrent check-outs cannot both succeed.
    const { affected } = await this.attendances.update(
      { id: attendance.id, checkOutAt: IsNull() },
      { checkOutAt: new Date(), checkOutPhoto: photo, updatedAt: new Date() },
    );
    if (!affected) throw rpcError(HttpStatus.CONFLICT, 'You have already checked out today');
    return this.attendances.findOneByOrFail({ id: attendance.id });
  }

  async findToday(employeeId: number): Promise<AttendanceView | null> {
    return this.attendances.findOneBy({ employeeId, attendanceDate: today() });
  }

  async findAll({ page, limit, employeeId, dateFrom, dateTo }: ListAttendanceQueryDto): Promise<Paginated<AttendanceView>> {
    const where: FindOptionsWhere<Attendance> = {};
    if (employeeId) where.employeeId = employeeId;
    if (dateFrom && dateTo) where.attendanceDate = Between(dateFrom, dateTo);
    else if (dateFrom) where.attendanceDate = MoreThanOrEqual(dateFrom);
    else if (dateTo) where.attendanceDate = LessThanOrEqual(dateTo);

    const [data, total] = await this.attendances.findAndCount({
      where,
      order: { attendanceDate: 'DESC', checkInAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, total, page, limit };
  }
}

function isDuplicateKey(err: unknown): boolean {
  return err instanceof QueryFailedError && (err.driverError as { code?: string }).code === 'ER_DUP_ENTRY';
}
