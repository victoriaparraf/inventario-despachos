import { Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import { Transacciones } from '../../../comun/infraestructura/database/transacciones';
import { Existencia } from '../../dominio/entidades/existencia';
import { IExistenciaRepositorio } from '../../dominio/repositorio/existencia-repositorio.interface';
import { ExistenciaEntity } from '../typeorm/existencia.entity';

@Injectable()
export class ExistenciaRepositorio implements IExistenciaRepositorio {
  constructor(private readonly transacciones: Transacciones) {}

  private get repositorio() {
    return this.transacciones.manager.getRepository(ExistenciaEntity);
  }

  async obtenerParaActualizar(productoId: string): Promise<Existencia | null> {
    // pessimistic_write = SELECT … FOR UPDATE. TypeORM exige que haya una transacción abierta.
    const fila = await this.repositorio.findOne({
      where: { productoId },
      lock: { mode: 'pessimistic_write' },
    });
    return fila ? this.aDominio(fila) : null;
  }

  async obtenerVariasParaActualizar(
    productoIds: string[],
  ): Promise<Existencia[]> {
    if (productoIds.length === 0) return [];
    // SELECT … WHERE producto_id IN (…) ORDER BY producto_id FOR UPDATE:
    // PostgreSQL bloquea las filas en el orden en que las devuelve, o sea, ordenadas.
    const filas = await this.repositorio.find({
      where: { productoId: In(productoIds) },
      order: { productoId: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
    return filas.map((fila) => this.aDominio(fila));
  }

  async guardar(existencia: Existencia): Promise<void> {
    await this.repositorio.update(
      { id: existencia.id },
      {
        fisico: existencia.getFisico(),
        reservado: existencia.getReservado(),
      },
    );
  }

  private aDominio(fila: ExistenciaEntity): Existencia {
    return new Existencia(
      fila.id,
      fila.productoId,
      fila.fisico,
      fila.reservado,
    );
  }
}
