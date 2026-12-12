import { ApiProperty } from '@nestjs/swagger';
import {
  TIPOS_MOVIMIENTO,
  type TipoMovimiento,
} from '../../../dominio/enums/tipo-movimiento';
import type { MovimientoInventario } from '../../../dominio/repositorio/movimiento-repositorio.interface';

/** Un movimiento del historial de un producto (CU-03). */
export class MovimientoRespuesta {
  id: string;

  @ApiProperty({ enum: TIPOS_MOVIMIENTO })
  tipo: TipoMovimiento;

  cantidad: number;

  /** Fecha y hora del movimiento (ISO 8601). */
  fecha: Date;

  /** Solicitud que lo originó (RESERVA, LIBERACION, SALIDA). */
  solicitudId: string | null;

  /** @example SOL-000123 */
  solicitudCodigo: string | null;

  /** Clave con la que se registró una ENTRADA. */
  claveIdempotencia: string | null;

  nota: string | null;

  static desde(movimiento: MovimientoInventario): MovimientoRespuesta {
    return {
      id: movimiento.id,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      fecha: movimiento.creadoEn,
      solicitudId: movimiento.solicitudId,
      solicitudCodigo: movimiento.solicitudCodigo,
      claveIdempotencia: movimiento.claveIdempotencia,
      nota: movimiento.nota,
    };
  }
}
