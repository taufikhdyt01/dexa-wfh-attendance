import { env } from '@app/common';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { RpcExceptionFilter } from './rpc-exception.filter';

/** HTTP pipeline shared by main.ts and the e2e tests, so tests exercise the real configuration. */
export function configureGateway(app: NestExpressApplication) {
  // Behind nginx or another reverse proxy: use X-Forwarded-For for rate limiting.
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  app.use(helmet());
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: env('CORS_ORIGIN', 'http://localhost:5173').split(','),
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new RpcExceptionFilter());
}

export function setupSwagger(app: NestExpressApplication) {
  const config = new DocumentBuilder()
    .setTitle('HRIS API')
    .setDescription(
      'API gateway in front of the auth, employee and attendance microservices',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
}
