import '@app/common/env';
import { env, envInt } from '@app/common';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GatewayModule } from './gateway.module';
import { UPLOAD_DIR } from './photo-upload';
import { RpcExceptionFilter } from './rpc-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(GatewayModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: env('CORS_ORIGIN', 'http://localhost:5173').split(',') });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new RpcExceptionFilter());
  app.useStaticAssets(UPLOAD_DIR, {
    prefix: '/uploads/',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  const swagger = new DocumentBuilder()
    .setTitle('Dexa WFH Attendance API')
    .setDescription('API gateway in front of the auth, employee and attendance microservices')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));

  const port = envInt('GATEWAY_PORT', 3000);
  await app.listen(port);
  Logger.log(`Gateway on http://localhost:${port}/api, docs at http://localhost:${port}/docs`, 'Bootstrap');
}
void bootstrap();
