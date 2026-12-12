import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { Entorno } from './comun/infraestructura/config/entorno';
import { configurarApp } from './comun/infraestructura/config/configurar-app';
import {
  configurarSwagger,
  RUTA_DOCUMENTACION,
} from './comun/infraestructura/config/configurar-swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configurarApp(app);
  configurarSwagger(app);

  const config = app.get<ConfigService<Entorno, true>>(ConfigService);

  // CORS: el frontend corre en otro origen (otro puerto) y llama a la API desde el
  // navegador. Sin esto, el navegador bloquea las respuestas. Solo se permite ese origen.
  app.enableCors({ origin: config.get('FRONTEND_URL', { infer: true }) });

  const puerto = config.get('PORT', { infer: true });
  await app.listen(puerto);

  const logger = new Logger('Bootstrap');
  logger.log(`API escuchando en http://localhost:${puerto}/api/v1`);
  logger.log(
    `Documentación en http://localhost:${puerto}/${RUTA_DOCUMENTACION}`,
  );
}
void bootstrap();
