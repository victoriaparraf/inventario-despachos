import { TipoMovimiento } from '../enums/tipo-movimiento';

export const MOVIMIENTO_REPOSITORIO = 'IMovimientoRepositorio';

/** Un movimiento de inventario tal como se registró (RN-09). Es solo dato: no tiene reglas. */
export interface MovimientoInventario {
  id: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  /** Origen de RESERVA, LIBERACION y SALIDA. */
  solicitudId: string | null;
  solicitudCodigo: string | null;
  /** Origen de una ENTRADA. */
  claveIdempotencia: string | null;
  nota: string | null;
  creadoEn: Date;
}

export type NuevoMovimiento = Pick<
  MovimientoInventario,
  | 'productoId'
  | 'tipo'
  | 'cantidad'
  | 'solicitudId'
  | 'claveIdempotencia'
  | 'nota'
>;

export interface IMovimientoRepositorio {
  registrar(movimiento: NuevoMovimiento): Promise<MovimientoInventario>;

  buscarEntradaPorClave(
    claveIdempotencia: string,
  ): Promise<MovimientoInventario | null>;

  /** Del más reciente al más antiguo (CU-03). */
  listarPorProducto(productoId: string): Promise<MovimientoInventario[]>;
}
