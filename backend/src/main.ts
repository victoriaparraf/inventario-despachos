import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { Entorno } from './config/entorno';
import { configurarApp } from './configurar-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configurarApp(app);

  const puerto = app
    .get<ConfigService<Entorno, true>>(ConfigService)
    .get('PORT', { infer: true });
  await app.listen(puerto);
  Logger.log(
    `API escuchando en http://localhost:${puerto}/api/v1`,
    'Bootstrap',
  );
}
void bootstrap();
