import { ApiProperty } from '@nestjs/swagger';
import {
  ESTADOS_SOLICITUD,
  type EstadoSolicitud,
} from '../../../dominio/enums/estado-solicitud';
import type { SolicitudResumen } from '../../../dominio/repositorio/solicitud-repositorio.interface';

/** Una solicitud en el listado (RF-09). */
export class SolicitudResumenRespuesta {
  id: string;

  /** @example SOL-000001 */
  codigo: string;

  @ApiProperty({ enum: ESTADOS_SOLICITUD })
  estado: EstadoSolicitud;

  /** @example Tienda Centro */
  solicitante: string;

  observaciones: string | null;

  /** Cantidad de renglones (productos distintos). */
  totalRenglones: number;

  creadoEn: Date;

  actualizadoEn: Date;

  static desde(solicitud: SolicitudResumen): SolicitudResumenRespuesta {
    return { ...solicitud };
  }
}
