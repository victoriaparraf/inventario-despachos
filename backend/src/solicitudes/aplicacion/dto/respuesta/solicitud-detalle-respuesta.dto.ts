import { ApiProperty } from '@nestjs/swagger';
import {
  ESTADOS_SOLICITUD,
  type EstadoSolicitud,
} from '../../../dominio/enums/estado-solicitud';
import type { SolicitudConDetalle } from '../../../dominio/repositorio/solicitud-repositorio.interface';

export class RenglonRespuesta {
  productoId: string;
  /** @example ARR-001 */
  productoCodigo: string;
  /** @example Arroz blanco 1 kg */
  productoNombre: string;
  cantidad: number;
}

/** Un cambio de estado de la solicitud (RF-10). */
export class CambioDeEstadoRespuesta {
  /** Nulo en la fila de creación. */
  @ApiProperty({ enum: ESTADOS_SOLICITUD, nullable: true })
  estadoAnterior: EstadoSolicitud | null;

  @ApiProperty({ enum: ESTADOS_SOLICITUD })
  estadoNuevo: EstadoSolicitud;

  fecha: Date;
}

/** Una solicitud con sus renglones y su historial de estados (CU-08). */
export class SolicitudDetalleRespuesta {
  id: string;

  /** @example SOL-000001 */
  codigo: string;

  @ApiProperty({ enum: ESTADOS_SOLICITUD })
  estado: EstadoSolicitud;

  solicitante: string;

  observaciones: string | null;

  creadoEn: Date;

  actualizadoEn: Date;

  detalles: RenglonRespuesta[];

  /** Del más antiguo al más reciente. */
  historial: CambioDeEstadoRespuesta[];

  static desde(solicitud: SolicitudConDetalle): SolicitudDetalleRespuesta {
    return { ...solicitud };
  }
}
