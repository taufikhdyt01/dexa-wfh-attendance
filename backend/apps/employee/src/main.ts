import '@app/common/env';
import { tcpOptions } from '@app/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { EmployeeModule } from './employee.module';

async function bootstrap() {
  const options = tcpOptions('EMPLOYEE');
  const app = await NestFactory.createMicroservice(EmployeeModule, options);
  await app.listen();
  Logger.log(
    `Employee service listening on tcp://${options.options.host}:${options.options.port}`,
    'Bootstrap',
  );
}
void bootstrap();
