import { NoEncontrado } from '../../../comun/dominio/errores/error-de-dominio';
import type { Existencia } from '../../../inventario/dominio/entidades/existencia';
import { InventarioInconsistente } from '../../../inventario/dominio/errores/inventario-inconsistente';
import type { IExistenciaRepositorio } from '../../../inventario/dominio/repositorio/existencia-repositorio.interface';
import type {
  DetalleSolicitud,
  Solicitud,
} from '../../dominio/entidades/solicitud';
import type { ISolicitudRepositorio } from '../../dominio/repositorio/solicitud-repositorio.interface';

/**
 * Pasos 1 y 3 de ADR-0003, compartidos por editar, confirmar, cancelar y despachar.
 * Solo se llaman dentro de `transacciones.ejecutar`: el bloqueo dura hasta el COMMIT.
 */

/** Paso 1: bloquea la fila de la solicitud. 404 si no existe. */
export async function bloquearSolicitud(
  solicitudes: ISolicitudRepositorio,
  id: string,
): Promise<Solicitud> {
  const solicitud = await solicitudes.obtenerParaActualizar(id);
  if (!solicitud) {
    throw new NoEncontrado('la solicitud', id);
  }
  return solicitud;
}

/** Un renglón junto a la existencia (ya bloqueada) de su producto. */
export interface RenglonConExistencia {
  detalle: DetalleSolicitud;
  existencia: Existencia;
}

/** Paso 3: bloquea las existencias de los productos de la solicitud, ordenadas por producto_id. */
export async function bloquearExistencias(
  existencias: IExistenciaRepositorio,
  detalles: DetalleSolicitud[],
): Promise<RenglonConExistencia[]> {
  const bloqueadas = await existencias.obtenerVariasParaActualizar(
    detalles.map((d) => d.productoId),
  );
  const porProducto = new Map(bloqueadas.map((e) => [e.productoId, e]));

  return detalles.map((detalle) => {
    const existencia = porProducto.get(detalle.productoId);
    if (!existencia) {
      // No debería pasar: cada producto nace con su existencia y no se borran.
      throw new InventarioInconsistente(
        `El producto ${detalle.productoId} no tiene existencia registrada.`,
      );
    }
    return { detalle, existencia };
  });
}
