import type { TipoMovimiento } from '../../../inventario/dominio/enums/tipo-movimiento';

export const DASHBOARD_REPOSITORIO = 'IDashboardRepositorio';

/** Un producto con disponible 0 (RF-12). Es solo dato: el dashboard no tiene reglas. */
export interface ProductoSinDisponibilidad {
  id: string;
  codigo: string;
  nombre: string;
  fisico: number;
  reservado: number;
}

/** Un movimiento reciente, con el producto y la solicitud ya resueltos para mostrarlo. */
export interface MovimientoReciente {
  id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  solicitudId: string | null;
  solicitudCodigo: string | null;
  fecha: Date;
}

/**
 * Consultas de solo lectura para los indicadores de CU-09.
 * Leen tablas de inventario y de solicitudes, pero nunca escriben: por eso el
 * dashboard no pasa por los repositorios ni las entidades de esos módulos.
 */
export interface IDashboardRepositorio {
  contarProductos(): Promise<number>;

  /** Cuántas solicitudes hay en un estado. */
  contarSolicitudes(estado: 'CONFIRMADA' | 'DESPACHADA'): Promise<number>;

  /** Productos cuyo disponible (físico − reservado) es 0, ordenados por código. */
  productosSinDisponibilidad(): Promise<ProductoSinDisponibilidad[]>;

  /** Los más recientes primero. */
  ultimosMovimientos(limite: number): Promise<MovimientoReciente[]>;
}
