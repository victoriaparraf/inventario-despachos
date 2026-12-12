import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/** Se intenta confirmar un borrador vacío (CU-05, criterio 5). Responde 400. */
export class SolicitudSinRenglones extends ErrorDeDominio {
  readonly categoria = 'VALIDACION';
  readonly codigo = 'SOLICITUD_SIN_RENGLONES';

  constructor() {
    super('No se puede confirmar una solicitud sin renglones.');
  }
}
