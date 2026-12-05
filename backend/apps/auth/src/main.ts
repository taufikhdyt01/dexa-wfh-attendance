import '@app/common/env';
import { tcpOptions } from '@app/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';

async function bootstrap() {
  const options = tcpOptions('AUTH');
  const app = await NestFactory.createMicroservice(AuthModule, options);
  await app.listen();
  Logger.log(
    `Auth service listening on tcp://${options.options.host}:${options.options.port}`,
    'Bootstrap',
  );
}
void bootstrap();
