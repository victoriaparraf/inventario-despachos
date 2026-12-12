import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RespuestaError } from './comun/infraestructura/http/respuesta-error';

export const RUTA_DOCUMENTACION = 'api/docs';

/**
 * Documentación interactiva de la API en /api/docs (RNF-07).
 * Se genera a partir de los controladores y DTO, así no se desactualiza.
 */
export function configurarSwagger(app: INestApplication): void {
  const configuracion = new DocumentBuilder()
    .setTitle('Inventario y despachos')
    .setDescription(
      'API REST para gestionar inventario y solicitudes de despacho. ' +
        'Todos los errores responden con la forma RespuestaError.',
    )
    .setVersion('1.0')
    .build();

  const documento = SwaggerModule.createDocument(app, configuracion, {
    extraModels: [RespuestaError],
  });
  SwaggerModule.setup(RUTA_DOCUMENTACION, app, documento);
}
