import {
  DateRangeQueryDto,
  HolidayDto,
  ListAttendanceQueryDto,
  PATTERNS,
  UpdateHolidayDto,
  UpdateWorkScheduleDto,
} from '@app/common';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AttendanceService,
  ClockInPayload,
  ClockOutPayload,
} from './attendance.service';
import { ScheduleService } from './schedule.service';

@Controller()
export class AttendanceController {
  constructor(
    private readonly attendance: AttendanceService,
    private readonly schedule: ScheduleService,
  ) {}

  @MessagePattern(PATTERNS.ATTENDANCE_CLOCK_IN)
  clockIn(@Payload() payload: ClockInPayload) {
    return this.attendance.clockIn(payload);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_CLOCK_OUT)
  clockOut(@Payload() payload: ClockOutPayload) {
    return this.attendance.clockOut(payload);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_BREAK_START)
  startBreak(@Payload() employeeId: number) {
    return this.attendance.startBreak(employeeId);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_BREAK_END)
  endBreak(@Payload() employeeId: number) {
    return this.attendance.endBreak(employeeId);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_TODAY)
  findToday(@Payload() employeeId: number) {
    return this.attendance.findToday(employeeId);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_FIND_ALL)
  findAll(@Payload() query: ListAttendanceQueryDto) {
    return this.attendance.findAll(query);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_DAILY_STATS)
  dailyStats(@Payload() range: Required<DateRangeQueryDto>) {
    return this.attendance.dailyStats(range);
  }

  @MessagePattern(PATTERNS.SCHEDULE_GET)
  getSchedule() {
    return this.schedule.getSchedule();
  }

  @MessagePattern(PATTERNS.SCHEDULE_UPDATE)
  updateSchedule(@Payload() dto: UpdateWorkScheduleDto) {
    return this.schedule.updateSchedule(dto);
  }

  @MessagePattern(PATTERNS.HOLIDAY_FIND_ALL)
  findHolidays(@Payload() range: DateRangeQueryDto) {
    return this.schedule.findHolidays(range);
  }

  @MessagePattern(PATTERNS.HOLIDAY_CREATE)
  createHoliday(@Payload() dto: HolidayDto) {
    return this.schedule.createHoliday(dto);
  }

  @MessagePattern(PATTERNS.HOLIDAY_UPDATE)
  updateHoliday(@Payload() { id, dto }: { id: number; dto: UpdateHolidayDto }) {
    return this.schedule.updateHoliday(id, dto);
  }

  @MessagePattern(PATTERNS.HOLIDAY_REMOVE)
  removeHoliday(@Payload() id: number) {
    return this.schedule.removeHoliday(id);
  }
}
