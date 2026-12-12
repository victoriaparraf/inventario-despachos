import { Inject, Injectable } from '@nestjs/common';
import { NoEncontrado } from '../../../../comun/dominio/errores/error-de-dominio';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../dominio/repositorio/producto-repositorio.interface';
import { ProductoRespuesta } from '../../dto/respuesta/producto-respuesta.dto';

/** CU-01: detalle de un producto con físico, reservado y disponible. */
@Injectable()
export class ObtenerProductoService {
  constructor(
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
  ) {}

  async execute(id: string): Promise<ProductoRespuesta> {
    const producto = await this.productos.obtener(id);
    if (!producto) {
      throw new NoEncontrado('el producto', id);
    }
    return ProductoRespuesta.desde(producto);
  }
}
