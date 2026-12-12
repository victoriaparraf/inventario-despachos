import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  IDashboardRepositorio,
  MovimientoReciente,
  ProductoSinDisponibilidad,
} from '../../dominio/repositorio/dashboard-repositorio.interface';

/**
 * Consultas SQL directas: son agregados (COUNT) y uniones de varias tablas que se
 * leen mejor en SQL que armadas con el QueryBuilder. Todas son de solo lectura.
 */
@Injectable()
export class DashboardRepositorio implements IDashboardRepositorio {
  constructor(private readonly dataSource: DataSource) {}

  async contarProductos(): Promise<number> {
    const [{ total }] = (await this.dataSource.query(
      `SELECT count(*)::int AS total FROM producto`,
    )) as Array<{ total: number }>;
    return total;
  }

  async contarSolicitudes(
    estado: 'CONFIRMADA' | 'DESPACHADA',
  ): Promise<number> {
    const [{ total }] = (await this.dataSource.query(
      `SELECT count(*)::int AS total FROM solicitud_despacho WHERE estado = $1`,
      [estado],
    )) as Array<{ total: number }>;
    return total;
  }

  productosSinDisponibilidad(): Promise<ProductoSinDisponibilidad[]> {
    return this.dataSource.query(
      `SELECT p.id, p.codigo, p.nombre, e.fisico, e.reservado
         FROM producto p
         JOIN existencia e ON e.producto_id = p.id
        WHERE e.fisico - e.reservado = 0
        ORDER BY p.codigo`,
    );
  }

  ultimosMovimientos(limite: number): Promise<MovimientoReciente[]> {
    return this.dataSource.query(
      `SELECT m.id, m.tipo, m.cantidad,
              p.id     AS "productoId",
              p.codigo AS "productoCodigo",
              p.nombre AS "productoNombre",
              s.id     AS "solicitudId",
              s.codigo AS "solicitudCodigo",
              m.creado_en AS fecha
         FROM movimiento_inventario m
         JOIN producto p ON p.id = m.producto_id
         LEFT JOIN solicitud_despacho s ON s.id = m.solicitud_id
        ORDER BY m.creado_en DESC, m.id DESC
        LIMIT $1`,
      [limite],
    );
  }
}
