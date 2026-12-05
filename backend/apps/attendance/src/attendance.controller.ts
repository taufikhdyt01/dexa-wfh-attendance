import { ListAttendanceQueryDto, PATTERNS } from '@app/common';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AttendanceService, CheckInPayload, CheckOutPayload } from './attendance.service';

@Controller()
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @MessagePattern(PATTERNS.ATTENDANCE_CHECK_IN)
  checkIn(@Payload() payload: CheckInPayload) {
    return this.attendance.checkIn(payload);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_CHECK_OUT)
  checkOut(@Payload() payload: CheckOutPayload) {
    return this.attendance.checkOut(payload);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_TODAY)
  findToday(@Payload() employeeId: number) {
    return this.attendance.findToday(employeeId);
  }

  @MessagePattern(PATTERNS.ATTENDANCE_FIND_ALL)
  findAll(@Payload() query: ListAttendanceQueryDto) {
    return this.attendance.findAll(query);
  }
}
