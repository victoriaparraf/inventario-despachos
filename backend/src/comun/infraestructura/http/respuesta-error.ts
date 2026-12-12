import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Forma única de todas las respuestas de error de la API.
 * El frontend la lee siempre igual, venga el error de la validación,
 * del dominio o de la base de datos.
 */
export class RespuestaError {
  @ApiProperty({ example: 409 })
  statusCode: number;

  @ApiProperty({
    example: 'TRANSICION_INVALIDA',
    description:
      'Identificador estable del error, pensado para el código del cliente',
  })
  codigo: string;

  @ApiProperty({
    example: 'La solicitud ya está Confirmada.',
    description: 'Mensaje legible para mostrar al usuario',
  })
  mensaje: string;

  @ApiPropertyOptional({
    description:
      'Información adicional: campos inválidos, productos sin disponible suficiente, etc.',
  })
  detalles?: unknown;
}
