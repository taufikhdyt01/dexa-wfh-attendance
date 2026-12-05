import { env, mysqlOptions } from '@app/common';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceController } from './attendance.controller';
import { Attendance, AttendanceBreak } from './attendance.entity';
import { AttendanceService } from './attendance.service';
import { CreateAttendances1764900100000 } from './migrations/1764900100000-CreateAttendances';
import { CreateAttendanceBreaks1764900200000 } from './migrations/1764900200000-CreateAttendanceBreaks';
import { CreateWorkSchedule1764900300000 } from './migrations/1764900300000-CreateWorkSchedule';
import { Holiday, WorkSchedule } from './schedule.entity';
import { ScheduleService } from './schedule.service';

const entities = [Attendance, AttendanceBreak, WorkSchedule, Holiday];

@Module({
  imports: [
    TypeOrmModule.forRoot(
      mysqlOptions(env('ATTENDANCE_DB_NAME', 'attendance_db'), entities, [
        CreateAttendances1764900100000,
        CreateAttendanceBreaks1764900200000,
        CreateWorkSchedule1764900300000,
      ]),
    ),
    TypeOrmModule.forFeature(entities),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService, ScheduleService],
})
export class AttendanceModule {}
