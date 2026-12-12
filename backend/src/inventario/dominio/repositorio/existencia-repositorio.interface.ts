import { Existencia } from '../entidades/existencia';

export const EXISTENCIA_REPOSITORIO = 'IExistenciaRepositorio';

export interface IExistenciaRepositorio {
  /**
   * Lee la existencia de un producto y BLOQUEA su fila (SELECT … FOR UPDATE)
   * hasta que termine la transacción (ADR-0003). Solo se usa dentro de una transacción.
   * Devuelve null si el producto no existe.
   */
  obtenerParaActualizar(productoId: string): Promise<Existencia | null>;

  /** Guarda físico y reservado. */
  guardar(existencia: Existencia): Promise<void>;
}
