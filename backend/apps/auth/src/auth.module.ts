import { env, SERVICES, tcpClients } from '@app/common';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    JwtModule.register({
      secret: env('JWT_SECRET'),
      signOptions: { expiresIn: env('JWT_EXPIRES_IN', '8h') as `${number}h` },
    }),
    tcpClients({ name: SERVICES.EMPLOYEE, envPrefix: 'EMPLOYEE' }),
  ],
  controllers: [AuthController],
})
export class AuthModule {}
