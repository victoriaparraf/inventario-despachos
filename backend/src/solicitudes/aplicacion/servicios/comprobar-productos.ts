import type { IProductoRepositorio } from '../../../inventario/dominio/repositorio/producto-repositorio.interface';
import type { DetalleSolicitud } from '../../dominio/entidades/solicitud';
import { ProductosInexistentes } from '../../dominio/errores/productos-inexistentes';

/** Falla con 400 si algún renglón apunta a un producto que no existe. Lo usan crear y editar. */
export async function comprobarQueLosProductosExisten(
  productos: IProductoRepositorio,
  detalles: DetalleSolicitud[],
): Promise<void> {
  const pedidos = detalles.map((d) => d.productoId);
  const existentes = new Set(await productos.idsExistentes(pedidos));
  const inexistentes = pedidos.filter((id) => !existentes.has(id));
  if (inexistentes.length > 0) {
    throw new ProductosInexistentes(inexistentes);
  }
}
