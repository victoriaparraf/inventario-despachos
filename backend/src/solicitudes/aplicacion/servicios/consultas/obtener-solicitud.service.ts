import { Inject, Injectable } from '@nestjs/common';
import { NoEncontrado } from '../../../../comun/dominio/errores/error-de-dominio';
import {
  type ISolicitudRepositorio,
  SOLICITUD_REPOSITORIO,
} from '../../../dominio/repositorio/solicitud-repositorio.interface';
import { SolicitudDetalleRespuesta } from '../../dto/respuesta/solicitud-detalle-respuesta.dto';

/** CU-08: una solicitud con sus renglones y su historial de estados (RF-10). */
@Injectable()
export class ObtenerSolicitudService {
  constructor(
    @Inject(SOLICITUD_REPOSITORIO)
    private readonly solicitudes: ISolicitudRepositorio,
  ) {}

  async execute(id: string): Promise<SolicitudDetalleRespuesta> {
    const solicitud = await this.solicitudes.obtenerConDetalle(id);
    if (!solicitud) {
      throw new NoEncontrado('la solicitud', id);
    }
    return SolicitudDetalleRespuesta.desde(solicitud);
  }
}
