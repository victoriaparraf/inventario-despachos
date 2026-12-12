import { Existencia } from '../entidades/existencia';

export const EXISTENCIA_REPOSITORIO = 'IExistenciaRepositorio';

export interface IExistenciaRepositorio {
  /**
   * Lee la existencia de un producto y BLOQUEA su fila (SELECT … FOR UPDATE)
   * hasta que termine la transacción (ADR-0003). Solo se usa dentro de una transacción.
   * Devuelve null si el producto no existe.
   */
  obtenerParaActualizar(productoId: string): Promise<Existencia | null>;

  /**
   * Igual que el anterior, pero para varios productos a la vez. Los bloquea SIEMPRE
   * ordenados por producto_id: si dos transacciones bloquean los mismos productos en
   * el mismo orden, nunca se esperan mutuamente (sin interbloqueos, ADR-0003).
   * Solo devuelve los que existen.
   */
  obtenerVariasParaActualizar(productoIds: string[]): Promise<Existencia[]>;

  /** Guarda físico y reservado. */
  guardar(existencia: Existencia): Promise<void>;
}
