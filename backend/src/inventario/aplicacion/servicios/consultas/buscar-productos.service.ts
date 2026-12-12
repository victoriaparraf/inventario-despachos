import { Inject, Injectable } from '@nestjs/common';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../dominio/repositorio/producto-repositorio.interface';
import { ProductoRespuesta } from '../../dto/respuesta/producto-respuesta.dto';

/** CU-01: buscar productos por nombre o código, con sus cantidades. */
@Injectable()
export class BuscarProductosService {
  constructor(
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
  ) {}

  async execute(texto?: string): Promise<ProductoRespuesta[]> {
    const productos = await this.productos.buscar(texto?.trim() || undefined);
    return productos.map((producto) => ProductoRespuesta.desde(producto));
  }
}
