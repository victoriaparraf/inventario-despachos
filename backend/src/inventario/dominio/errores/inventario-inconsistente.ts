import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/**
 * Se intentó liberar o despachar más de lo reservado. No debería pasar si las
 * solicitudes siguen sus transiciones; si pasa, es un error de programación y
 * se detiene la operación antes de que la base lo rechace.
 */
export class InventarioInconsistente extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'INVENTARIO_INCONSISTENTE';

  constructor(mensaje: string) {
    super(mensaje);
  }
}
