import '@app/common/env';
import { envInt } from '@app/common';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { GatewayModule } from './gateway.module';
import { configureGateway, setupSwagger } from './setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(GatewayModule);
  configureGateway(app);
  setupSwagger(app);

  const port = envInt('GATEWAY_PORT', 3000);
  await app.listen(port);
  Logger.log(
    `Gateway on http://localhost:${port}/api, docs at http://localhost:${port}/docs`,
    'Bootstrap',
  );
}
void bootstrap();
