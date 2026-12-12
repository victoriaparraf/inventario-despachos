import type { INestApplication } from '@nestjs/common';

/**
 * Configuración HTTP común. La usan main.ts y las pruebas e2e,
 * para que los tests prueben la API tal como se publica.
 */
export function configurarApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
}
