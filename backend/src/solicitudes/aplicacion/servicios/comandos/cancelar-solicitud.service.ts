import { Inject, Injectable } from '@nestjs/common';
import { Transacciones } from '../../../../comun/infraestructura/database/transacciones';
import {
  EXISTENCIA_REPOSITORIO,
  type IExistenciaRepositorio,
} from '../../../../inventario/dominio/repositorio/existencia-repositorio.interface';
import {
  type IMovimientoRepositorio,
  MOVIMIENTO_REPOSITORIO,
} from '../../../../inventario/dominio/repositorio/movimiento-repositorio.interface';
import {
  type ISolicitudRepositorio,
  SOLICITUD_REPOSITORIO,
} from '../../../dominio/repositorio/solicitud-repositorio.interface';
import { SolicitudDetalleRespuesta } from '../../dto/respuesta/solicitud-detalle-respuesta.dto';
import { bloquearExistencias, bloquearSolicitud } from '../bloqueos';
import { ObtenerSolicitudService } from '../consultas/obtener-solicitud.service';

/**
 * CU-06: cancelar una solicitud.
 * - Si estaba CONFIRMADA, libera lo reservado (RN-04).
 * - Si era un BORRADOR, no toca el inventario (RN-02).
 */
@Injectable()
export class CancelarSolicitudService {
  constructor(
    private readonly transacciones: Transacciones,
    @Inject(SOLICITUD_REPOSITORIO)
    private readonly solicitudes: ISolicitudRepositorio,
    @Inject(EXISTENCIA_REPOSITORIO)
    private readonly existencias: IExistenciaRepositorio,
    @Inject(MOVIMIENTO_REPOSITORIO)
    private readonly movimientos: IMovimientoRepositorio,
    private readonly obtenerSolicitud: ObtenerSolicitudService,
  ) {}

  async execute(id: string): Promise<SolicitudDetalleRespuesta> {
    await this.transacciones.ejecutar(async () => {
      const solicitud = await bloquearSolicitud(this.solicitudes, id);

      const estadoAnterior = solicitud.getEstado();
      solicitud.cancelar(); // 409 si ya estaba cancelada o despachada (RN-06)

      if (estadoAnterior === 'CONFIRMADA') {
        const renglones = await bloquearExistencias(
          this.existencias,
          solicitud.getDetalles(),
        );
        for (const { detalle, existencia } of renglones) {
          existencia.liberar(detalle.cantidad);
          await this.existencias.guardar(existencia);
          await this.movimientos.registrar({
            productoId: detalle.productoId,
            tipo: 'LIBERACION',
            cantidad: detalle.cantidad,
            solicitudId: id,
            claveIdempotencia: null,
            nota: null,
          });
        }
      }

      await this.solicitudes.guardarEstado(solicitud);
      await this.solicitudes.registrarCambioDeEstado(
        id,
        estadoAnterior,
        solicitud.getEstado(),
      );
    });

    return this.obtenerSolicitud.execute(id);
  }
}
