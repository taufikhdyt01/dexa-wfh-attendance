import {
  DateRangeQueryDto,
  HolidayDto,
  HolidayView,
  rpcError,
  UpdateHolidayDto,
  UpdateWorkScheduleDto,
  WorkScheduleView,
} from '@app/common';
import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { Holiday, WorkSchedule } from './schedule.entity';

const SCHEDULE_ID = 1;

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(WorkSchedule)
    private readonly schedules: Repository<WorkSchedule>,
    @InjectRepository(Holiday) private readonly holidays: Repository<Holiday>,
  ) {}

  getSchedule(): Promise<WorkScheduleView> {
    return this.schedules.findOneByOrFail({ id: SCHEDULE_ID });
  }

  async updateSchedule(dto: UpdateWorkScheduleDto): Promise<WorkScheduleView> {
    await this.schedules.save({
      id: SCHEDULE_ID,
      ...dto,
      updatedAt: new Date(),
    });
    return this.getSchedule();
  }

  findHolidays({
    dateFrom,
    dateTo,
  }: DateRangeQueryDto): Promise<HolidayView[]> {
    const where: FindOptionsWhere<Holiday> = {};
    if (dateFrom && dateTo) where.date = Between(dateFrom, dateTo);
    else if (dateFrom) where.date = MoreThanOrEqual(dateFrom);
    else if (dateTo) where.date = LessThanOrEqual(dateTo);
    return this.holidays.find({ where, order: { date: 'ASC' } });
  }

  isHoliday(date: string): Promise<boolean> {
    return this.holidays.existsBy({ date });
  }

  createHoliday(dto: HolidayDto): Promise<HolidayView> {
    return this.saveHoliday(this.holidays.create(dto));
  }

  async updateHoliday(id: number, dto: UpdateHolidayDto): Promise<HolidayView> {
    const holiday = await this.holidays.findOneBy({ id });
    if (!holiday)
      throw rpcError(HttpStatus.NOT_FOUND, `Holiday ${id} not found`);
    return this.saveHoliday(this.holidays.merge(holiday, dto));
  }

  async removeHoliday(id: number): Promise<{ id: number }> {
    const { affected } = await this.holidays.delete(id);
    if (!affected)
      throw rpcError(HttpStatus.NOT_FOUND, `Holiday ${id} not found`);
    return { id };
  }

  private async saveHoliday(holiday: Holiday): Promise<HolidayView> {
    try {
      return await this.holidays.save(holiday);
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw rpcError(
          HttpStatus.CONFLICT,
          'There is already a holiday on that date',
        );
      }
      throw err;
    }
  }
}
