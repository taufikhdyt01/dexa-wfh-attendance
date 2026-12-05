import { env, mysqlOptions } from '@app/common';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceController } from './attendance.controller';
import { Attendance, AttendanceBreak } from './attendance.entity';
import { AttendanceService } from './attendance.service';
import { CreateAttendances1764900100000 } from './migrations/1764900100000-CreateAttendances';
import { CreateAttendanceBreaks1764900200000 } from './migrations/1764900200000-CreateAttendanceBreaks';
import { CreateWorkSchedule1764900300000 } from './migrations/1764900300000-CreateWorkSchedule';
import { AddAttendanceLocation1764900400000 } from './migrations/1764900400000-AddAttendanceLocation';
import { CreateRequests1764900500000 } from './migrations/1764900500000-CreateRequests';
import { AttendanceCorrection, LeaveRequest } from './request.entity';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';
import { Holiday, WorkSchedule } from './schedule.entity';
import { ScheduleService } from './schedule.service';

const entities = [
  Attendance,
  AttendanceBreak,
  WorkSchedule,
  Holiday,
  LeaveRequest,
  AttendanceCorrection,
];

const migrations = [
  CreateAttendances1764900100000,
  CreateAttendanceBreaks1764900200000,
  CreateWorkSchedule1764900300000,
  AddAttendanceLocation1764900400000,
  CreateRequests1764900500000,
];

@Module({
  imports: [
    TypeOrmModule.forRoot(
      mysqlOptions(
        env('ATTENDANCE_DB_NAME', 'attendance_db'),
        entities,
        migrations,
      ),
    ),
    TypeOrmModule.forFeature(entities),
  ],
  controllers: [AttendanceController, RequestsController],
  providers: [AttendanceService, ScheduleService, RequestsService],
})
export class AttendanceModule {}
