import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/** Las cantidades son enteras y mayores que 0 (D-07). */
export class CantidadInvalida extends ErrorDeDominio {
  readonly categoria = 'VALIDACION';
  readonly codigo = 'CANTIDAD_INVALIDA';

  constructor(cantidad: number) {
    super(
      `La cantidad debe ser un número entero mayor que 0 y vale ${cantidad}.`,
    );
  }
}
