import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

/** Un campo del cuerpo o de la query que no pasó la validación. */
export interface CampoInvalido {
  /** Ruta del campo, por ejemplo 'detalles.0.cantidad'. */
  campo: string;
  problemas: string[];
}

/**
 * Error que lanza el ValidationPipe global cuando la petición tiene forma inválida.
 * Aplana los errores anidados (renglones de una solicitud) para que el cliente
 * sepa exactamente qué campo corregir.
 */
export class EntradaInvalida extends BadRequestException {
  constructor(readonly campos: CampoInvalido[]) {
    super('Los datos enviados no son válidos.');
  }

  static desde(errores: ValidationError[]): EntradaInvalida {
    return new EntradaInvalida(aplanar(errores));
  }
}

function aplanar(errores: ValidationError[], prefijo = ''): CampoInvalido[] {
  return errores.flatMap((error) => {
    const campo = prefijo ? `${prefijo}.${error.property}` : error.property;
    const propios: CampoInvalido[] = error.constraints
      ? [{ campo, problemas: Object.values(error.constraints) }]
      : [];
    return [...propios, ...aplanar(error.children ?? [], campo)];
  });
}
