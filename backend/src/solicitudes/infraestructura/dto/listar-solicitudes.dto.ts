import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import {
  ESTADOS_SOLICITUD,
  type EstadoSolicitud,
} from '../../dominio/enums/estado-solicitud';

/** Query de GET /solicitudes. */
export class ListarSolicitudesDto {
  @ApiPropertyOptional({ enum: ESTADOS_SOLICITUD })
  @IsOptional()
  @IsIn(ESTADOS_SOLICITUD, {
    message: `estado debe ser uno de: ${ESTADOS_SOLICITUD.join(', ')}`,
  })
  estado?: EstadoSolicitud;
}
