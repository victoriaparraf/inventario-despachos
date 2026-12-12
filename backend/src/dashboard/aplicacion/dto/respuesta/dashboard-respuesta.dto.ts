import { ApiProperty } from '@nestjs/swagger';
import {
  TIPOS_MOVIMIENTO,
  type TipoMovimiento,
} from '../../../../inventario/dominio/enums/tipo-movimiento';

export class ProductoSinDisponibilidadRespuesta {
  id: string;
  /** @example DET-001 */
  codigo: string;
  /** @example Detergente en polvo 1 kg */
  nombre: string;
  fisico: number;
  reservado: number;
}

export class MovimientoRecienteRespuesta {
  id: string;

  @ApiProperty({ enum: TIPOS_MOVIMIENTO })
  tipo: TipoMovimiento;

  cantidad: number;
  productoId: string;
  /** @example ARR-001 */
  productoCodigo: string;
  productoNombre: string;
  solicitudId: string | null;
  /** @example SOL-000123 */
  solicitudCodigo: string | null;
  fecha: Date;
}

/** Los cinco indicadores de RF-12. */
export class DashboardRespuesta {
  totalProductos: number;

  /** Solicitudes CONFIRMADAS: ya tienen mercancía reservada y falta despacharlas (D-09). */
  solicitudesPendientes: number;

  solicitudesDespachadas: number;

  /** Productos con disponible 0. */
  productosSinDisponibilidad: ProductoSinDisponibilidadRespuesta[];

  /** Los 10 más recientes (D-10). */
  ultimosMovimientos: MovimientoRecienteRespuesta[];
}
