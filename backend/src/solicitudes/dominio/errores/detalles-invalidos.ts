import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/** Los renglones de una solicitud no cumplen las reglas (D-07, D-12). Responde 400. */
export class DetallesInvalidos extends ErrorDeDominio {
  readonly categoria = 'VALIDACION';
  readonly codigo = 'DETALLES_INVALIDOS';

  constructor(mensaje: string, detalles?: unknown) {
    super(mensaje, detalles);
  }
}
