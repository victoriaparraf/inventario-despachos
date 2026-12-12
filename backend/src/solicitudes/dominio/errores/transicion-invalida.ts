import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';
import { EstadoSolicitud } from '../enums/estado-solicitud';

/**
 * El cambio de estado no está permitido desde el estado actual (DD-02), o ya se hizo
 * (confirmar dos veces, despachar dos veces). Responde 409 con el estado actual (D-16).
 */
export class TransicionInvalida extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'TRANSICION_INVALIDA';

  constructor(estadoActual: EstadoSolicitud, estadoPedido: EstadoSolicitud) {
    super(
      `No se puede pasar una solicitud ${estadoActual} a ${estadoPedido}.`,
      { estadoActual, estadoPedido },
    );
  }
}
