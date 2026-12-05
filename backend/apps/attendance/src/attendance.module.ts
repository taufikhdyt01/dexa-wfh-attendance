import { env, mysqlOptions } from '@app/common';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceController } from './attendance.controller';
import { Attendance } from './attendance.entity';
import { AttendanceService } from './attendance.service';
import { CreateAttendances1764900100000 } from './migrations/1764900100000-CreateAttendances';

@Module({
  imports: [
    TypeOrmModule.forRoot(
      mysqlOptions(env('ATTENDANCE_DB_NAME', 'attendance_db'), [Attendance], [CreateAttendances1764900100000]),
    ),
    TypeOrmModule.forFeature([Attendance]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AttendanceModule {}
