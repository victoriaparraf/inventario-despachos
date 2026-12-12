import { Inject, Injectable } from '@nestjs/common';
import { NoEncontrado } from '../../../../comun/dominio/errores/error-de-dominio';
import {
  type IMovimientoRepositorio,
  MOVIMIENTO_REPOSITORIO,
} from '../../../dominio/repositorio/movimiento-repositorio.interface';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../dominio/repositorio/producto-repositorio.interface';
import { MovimientoRespuesta } from '../../dto/respuesta/movimiento-respuesta.dto';

/** CU-03: historial de movimientos de un producto, del más reciente al más antiguo. */
@Injectable()
export class ListarMovimientosService {
  constructor(
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
    @Inject(MOVIMIENTO_REPOSITORIO)
    private readonly movimientos: IMovimientoRepositorio,
  ) {}

  async execute(productoId: string): Promise<MovimientoRespuesta[]> {
    // Sin esta comprobación, un producto inexistente devolvería una lista vacía en vez de 404.
    if (!(await this.productos.existe(productoId))) {
      throw new NoEncontrado('el producto', productoId);
    }
    const movimientos = await this.movimientos.listarPorProducto(productoId);
    return movimientos.map((movimiento) =>
      MovimientoRespuesta.desde(movimiento),
    );
  }
}
