import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/** Un producto que no alcanza para lo que se pide. */
export interface FaltanteDeInventario {
  productoId: string;
  solicitado: number;
  disponible: number;
}

/**
 * No hay disponible suficiente (RN-01, RN-07). Responde 409 y lista los productos
 * que no alcanzan, para que el operador sepa qué corregir.
 */
export class InventarioInsuficiente extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'INVENTARIO_INSUFICIENTE';

  constructor(readonly faltantes: FaltanteDeInventario[]) {
    super('No hay disponible suficiente.', faltantes);
  }
}
