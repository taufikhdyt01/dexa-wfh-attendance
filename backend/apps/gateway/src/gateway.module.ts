import { env, SERVICES, tcpClients } from '@app/common';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AttendanceController } from './attendance.controller';
import { AuthController } from './auth.controller';
import { EmployeesController } from './employees.controller';
import { JwtAuthGuard, RolesGuard } from './security';

@Module({
  imports: [
    JwtModule.register({ secret: env('JWT_SECRET') }),
    tcpClients(
      { name: SERVICES.AUTH, envPrefix: 'AUTH' },
      { name: SERVICES.EMPLOYEE, envPrefix: 'EMPLOYEE' },
      { name: SERVICES.ATTENDANCE, envPrefix: 'ATTENDANCE' },
    ),
  ],
  controllers: [AuthController, EmployeesController, AttendanceController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class GatewayModule {}
