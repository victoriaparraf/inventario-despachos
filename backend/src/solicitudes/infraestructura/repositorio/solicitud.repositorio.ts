import { Injectable } from '@nestjs/common';
import { Transacciones } from '../../../comun/infraestructura/database/transacciones';
import { Solicitud } from '../../dominio/entidades/solicitud';
import { EstadoSolicitud } from '../../dominio/enums/estado-solicitud';
import {
  ISolicitudRepositorio,
  NuevaSolicitud,
  SolicitudConDetalle,
  SolicitudResumen,
} from '../../dominio/repositorio/solicitud-repositorio.interface';
import { DetalleSolicitudEntity } from '../typeorm/detalle-solicitud.entity';
import { HistorialEstadoSolicitudEntity } from '../typeorm/historial-estado-solicitud.entity';
import { SolicitudDespachoEntity } from '../typeorm/solicitud-despacho.entity';

@Injectable()
export class SolicitudRepositorio implements ISolicitudRepositorio {
  constructor(private readonly transacciones: Transacciones) {}

  private get manager() {
    return this.transacciones.manager;
  }

  async crear(nueva: NuevaSolicitud): Promise<string> {
    // El código sale de una secuencia: nunca se repite, aunque se creen dos a la vez.
    const [{ numero }] = (await this.manager.query(
      `SELECT nextval('solicitud_codigo_seq') AS numero`,
    )) as Array<{ numero: string }>;

    const solicitud = await this.manager.save(
      this.manager.create(SolicitudDespachoEntity, {
        codigo: `SOL-${numero.padStart(6, '0')}`,
        estado: 'BORRADOR',
        solicitante: nueva.solicitante,
        observaciones: nueva.observaciones,
      }),
    );
    await this.insertarDetalles(solicitud.id, nueva.detalles);
    return solicitud.id;
  }

  async obtenerParaActualizar(id: string): Promise<Solicitud | null> {
    // pessimistic_write = SELECT … FOR UPDATE sobre la fila de la solicitud.
    const fila = await this.manager.findOne(SolicitudDespachoEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!fila) return null;

    const detalles = await this.manager.find(DetalleSolicitudEntity, {
      where: { solicitudId: id },
      order: { productoId: 'ASC' },
    });
    return new Solicitud(
      fila.id,
      fila.codigo,
      fila.estado,
      detalles.map((d) => ({ productoId: d.productoId, cantidad: d.cantidad })),
    );
  }

  async guardarDetalles(solicitud: Solicitud): Promise<void> {
    await this.manager.delete(DetalleSolicitudEntity, {
      solicitudId: solicitud.id,
    });
    await this.insertarDetalles(solicitud.id, solicitud.getDetalles());
    // Marca la solicitud como modificada (actualizado_en).
    await this.manager
      .createQueryBuilder()
      .update(SolicitudDespachoEntity)
      .set({ actualizadoEn: () => 'now()' })
      .where('id = :id', { id: solicitud.id })
      .execute();
  }

  async guardarEstado(solicitud: Solicitud): Promise<void> {
    await this.manager
      .createQueryBuilder()
      .update(SolicitudDespachoEntity)
      .set({ estado: solicitud.getEstado(), actualizadoEn: () => 'now()' })
      .where('id = :id', { id: solicitud.id })
      .execute();
  }

  async registrarCambioDeEstado(
    solicitudId: string,
    estadoAnterior: EstadoSolicitud | null,
    estadoNuevo: EstadoSolicitud,
  ): Promise<void> {
    await this.manager.insert(HistorialEstadoSolicitudEntity, {
      solicitudId,
      estadoAnterior,
      estadoNuevo,
    });
  }

  async listar(estado?: EstadoSolicitud): Promise<SolicitudResumen[]> {
    const consulta = this.manager
      .createQueryBuilder(SolicitudDespachoEntity, 'solicitud')
      .leftJoin('solicitud.detalles', 'detalle')
      .select([
        'solicitud.id AS id',
        'solicitud.codigo AS codigo',
        'solicitud.estado AS estado',
        'solicitud.solicitante AS solicitante',
        'solicitud.observaciones AS observaciones',
        'solicitud.creado_en AS "creadoEn"',
        'solicitud.actualizado_en AS "actualizadoEn"',
        'COUNT(detalle.id)::int AS "totalRenglones"',
      ])
      .groupBy('solicitud.id')
      .orderBy('solicitud.creado_en', 'DESC')
      .addOrderBy('solicitud.codigo', 'DESC');
    if (estado) {
      consulta.where('solicitud.estado = :estado', { estado });
    }
    return consulta.getRawMany<SolicitudResumen>();
  }

  async obtenerConDetalle(id: string): Promise<SolicitudConDetalle | null> {
    const fila = await this.manager.findOne(SolicitudDespachoEntity, {
      where: { id },
      relations: { detalles: { producto: true }, historial: true },
    });
    if (!fila) return null;

    return {
      id: fila.id,
      codigo: fila.codigo,
      estado: fila.estado,
      solicitante: fila.solicitante,
      observaciones: fila.observaciones,
      creadoEn: fila.creadoEn,
      actualizadoEn: fila.actualizadoEn,
      detalles: (fila.detalles ?? [])
        .map((d) => ({
          productoId: d.productoId,
          productoCodigo: d.producto?.codigo ?? '',
          productoNombre: d.producto?.nombre ?? '',
          cantidad: d.cantidad,
        }))
        .sort((a, b) => a.productoCodigo.localeCompare(b.productoCodigo)),
      historial: (fila.historial ?? [])
        .map((h) => ({
          estadoAnterior: h.estadoAnterior,
          estadoNuevo: h.estadoNuevo,
          fecha: h.creadoEn,
        }))
        .sort((a, b) => a.fecha.getTime() - b.fecha.getTime()),
    };
  }

  private async insertarDetalles(
    solicitudId: string,
    detalles: NuevaSolicitud['detalles'],
  ): Promise<void> {
    if (detalles.length === 0) return;
    await this.manager.insert(
      DetalleSolicitudEntity,
      detalles.map((d) => ({
        solicitudId,
        productoId: d.productoId,
        cantidad: d.cantidad,
      })),
    );
  }
}
