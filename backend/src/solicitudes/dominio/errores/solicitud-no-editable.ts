import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';
import { EstadoSolicitud } from '../enums/estado-solicitud';

/** Solo un Borrador se edita (D-01, DD-02). Responde 409 con el estado actual. */
export class SolicitudNoEditable extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'SOLICITUD_NO_EDITABLE';

  constructor(estadoActual: EstadoSolicitud) {
    super(
      `Solo se pueden editar solicitudes en BORRADOR; esta está ${estadoActual}.`,
      { estadoActual },
    );
  }
}
