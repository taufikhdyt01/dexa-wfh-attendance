import { env, SERVICES, tcpClients } from '@app/common';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AttendanceController } from './attendance.controller';
import { AuthController } from './auth.controller';
import { DashboardController } from './dashboard.controller';
import { EmployeesController } from './employees.controller';
import { JwtAuthGuard, RolesGuard } from './security';
import { WorkScheduleController } from './work-schedule.controller';

@Module({
  imports: [
    JwtModule.register({ secret: env('JWT_SECRET') }),
    tcpClients(
      { name: SERVICES.AUTH, envPrefix: 'AUTH' },
      { name: SERVICES.EMPLOYEE, envPrefix: 'EMPLOYEE' },
      { name: SERVICES.ATTENDANCE, envPrefix: 'ATTENDANCE' },
    ),
  ],
  controllers: [AuthController, DashboardController, EmployeesController, AttendanceController, WorkScheduleController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class GatewayModule {}
