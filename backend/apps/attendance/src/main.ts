import '@app/common/env';
import { tcpOptions } from '@app/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AttendanceModule } from './attendance.module';

async function bootstrap() {
  const options = tcpOptions('ATTENDANCE');
  const app = await NestFactory.createMicroservice(AttendanceModule, options);
  await app.listen();
  Logger.log(
    `Attendance service listening on tcp://${options.options.host}:${options.options.port}`,
    'Bootstrap',
  );
}
void bootstrap();
