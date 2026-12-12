import { INestApplication, ValidationPipe } from '@nestjs/common';
import { EntradaInvalida } from './comun/infraestructura/http/entrada-invalida';
import { FiltroDeErrores } from './comun/infraestructura/http/filtro-de-errores';

/**
 * Configuración HTTP común. La usan main.ts y las pruebas e2e,
 * para que los tests prueben la API tal como se publica.
 */
export function configurarApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');

  // Valida la forma de toda petición con los decoradores de class-validator de los DTO.
  // El backend valida siempre, aunque el frontend ya lo haya hecho (ADR-0001).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta propiedades que el DTO no declara
      forbidNonWhitelisted: true, // y responde 400 si llegan, en vez de ignorarlas en silencio
      transform: true, // convierte el JSON en instancias del DTO (y los parámetros a su tipo)
      exceptionFactory: (errores) => EntradaInvalida.desde(errores),
    }),
  );

  // Traduce errores de dominio, de validación y de la base a 400, 404, 409 o 500.
  app.useGlobalFilters(new FiltroDeErrores());

  app.enableShutdownHooks();
}
