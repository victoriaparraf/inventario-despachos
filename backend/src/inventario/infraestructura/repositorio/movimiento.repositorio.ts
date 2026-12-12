import { Injectable } from '@nestjs/common';
import { Transacciones } from '../../../comun/infraestructura/database/transacciones';
import {
  IMovimientoRepositorio,
  MovimientoInventario,
  NuevoMovimiento,
} from '../../dominio/repositorio/movimiento-repositorio.interface';
import { MovimientoInventarioEntity } from '../typeorm/movimiento-inventario.entity';

@Injectable()
export class MovimientoRepositorio implements IMovimientoRepositorio {
  constructor(private readonly transacciones: Transacciones) {}

  private get repositorio() {
    return this.transacciones.manager.getRepository(MovimientoInventarioEntity);
  }

  async registrar(movimiento: NuevoMovimiento): Promise<MovimientoInventario> {
    const fila = await this.repositorio.save(
      this.repositorio.create(movimiento),
    );
    return this.aDominio(fila);
  }

  async buscarEntradaPorClave(
    claveIdempotencia: string,
  ): Promise<MovimientoInventario | null> {
    const fila = await this.repositorio.findOne({
      where: { claveIdempotencia, tipo: 'ENTRADA' },
    });
    return fila ? this.aDominio(fila) : null;
  }

  async listarPorProducto(productoId: string): Promise<MovimientoInventario[]> {
    // Se trae la solicitud de origen para mostrar su código legible (SOL-000123).
    const filas = await this.repositorio.find({
      where: { productoId },
      relations: { solicitud: true },
      order: { creadoEn: 'DESC', id: 'DESC' },
    });
    return filas.map((fila) => this.aDominio(fila));
  }

  private aDominio(fila: MovimientoInventarioEntity): MovimientoInventario {
    return {
      id: fila.id,
      productoId: fila.productoId,
      tipo: fila.tipo,
      cantidad: fila.cantidad,
      solicitudId: fila.solicitudId,
      solicitudCodigo: fila.solicitud?.codigo ?? null,
      claveIdempotencia: fila.claveIdempotencia,
      nota: fila.nota,
      creadoEn: fila.creadoEn,
    };
  }
}
