import { Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import { Transacciones } from '../../../comun/infraestructura/database/transacciones';
import {
  IProductoRepositorio,
  ProductoConExistencia,
} from '../../dominio/repositorio/producto-repositorio.interface';
import { ExistenciaEntity } from '../typeorm/existencia.entity';
import { ProductoEntity } from '../typeorm/producto.entity';

interface FilaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  fisico: number;
  reservado: number;
}

@Injectable()
export class ProductoRepositorio implements IProductoRepositorio {
  constructor(private readonly transacciones: Transacciones) {}

  /** Producto unido a su existencia, con las columnas que devuelve la API. */
  private consulta() {
    return this.transacciones.manager
      .getRepository(ProductoEntity)
      .createQueryBuilder('producto')
      .innerJoin(
        ExistenciaEntity,
        'existencia',
        'existencia.producto_id = producto.id',
      )
      .select([
        'producto.id AS id',
        'producto.codigo AS codigo',
        'producto.nombre AS nombre',
        'producto.descripcion AS descripcion',
        'existencia.fisico AS fisico',
        'existencia.reservado AS reservado',
      ]);
  }

  async buscar(texto?: string): Promise<ProductoConExistencia[]> {
    const consulta = this.consulta().orderBy('producto.codigo', 'ASC');
    if (texto) {
      // Los comodines % y _ que escriba el usuario se buscan como texto normal.
      const patron = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
      consulta.where(
        '(producto.codigo ILIKE :patron OR producto.nombre ILIKE :patron)',
        { patron },
      );
    }
    return consulta.getRawMany<FilaProducto>();
  }

  async obtener(id: string): Promise<ProductoConExistencia | null> {
    const fila = await this.consulta()
      .where('producto.id = :id', { id })
      .getRawOne<FilaProducto>();
    return fila ?? null;
  }

  existe(id: string): Promise<boolean> {
    return this.transacciones.manager
      .getRepository(ProductoEntity)
      .existsBy({ id });
  }

  async idsExistentes(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const filas = await this.transacciones.manager
      .getRepository(ProductoEntity)
      .find({ select: { id: true }, where: { id: In(ids) } });
    return filas.map((fila) => fila.id);
  }
}
