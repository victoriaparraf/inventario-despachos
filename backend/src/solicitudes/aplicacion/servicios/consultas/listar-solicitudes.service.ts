import { Inject, Injectable } from '@nestjs/common';
import { EstadoSolicitud } from '../../../dominio/enums/estado-solicitud';
import {
  type ISolicitudRepositorio,
  SOLICITUD_REPOSITORIO,
} from '../../../dominio/repositorio/solicitud-repositorio.interface';
import { SolicitudResumenRespuesta } from '../../dto/respuesta/solicitud-resumen-respuesta.dto';

/** CU-08: listar solicitudes, opcionalmente filtradas por estado (RF-09). */
@Injectable()
export class ListarSolicitudesService {
  constructor(
    @Inject(SOLICITUD_REPOSITORIO)
    private readonly solicitudes: ISolicitudRepositorio,
  ) {}

  async execute(
    estado?: EstadoSolicitud,
  ): Promise<SolicitudResumenRespuesta[]> {
    const solicitudes = await this.solicitudes.listar(estado);
    return solicitudes.map((s) => SolicitudResumenRespuesta.desde(s));
  }
}
