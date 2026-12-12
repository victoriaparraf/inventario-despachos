import { Inject, Injectable } from '@nestjs/common';
import { Transacciones } from '../../../../comun/infraestructura/database/transacciones';
import { InventarioInsuficiente } from '../../../../inventario/dominio/errores/inventario-insuficiente';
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
 * CU-05: confirmar un borrador y reservar su mercancía.
 * Todo o nada (RN-07): si un solo producto no alcanza, no se reserva ninguno.
 */
@Injectable()
export class ConfirmarSolicitudService {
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
    // Los seis pasos de ADR-0003, en una sola transacción.
    await this.transacciones.ejecutar(async () => {
      // 1. Bloquear la solicitud: una segunda petición sobre ella espera aquí.
      const solicitud = await bloquearSolicitud(this.solicitudes, id);

      // 2. ¿Se puede confirmar? (409 si no es borrador; 400 si no tiene renglones)
      const estadoAnterior = solicitud.getEstado();
      solicitud.confirmar();

      // 3. Bloquear las existencias, ordenadas por producto.
      const renglones = await bloquearExistencias(
        this.existencias,
        solicitud.getDetalles(),
      );

      // 4. Revisar TODOS los renglones antes de tocar nada, para avisar de todos los que faltan.
      const faltantes = renglones
        .filter(
          ({ detalle, existencia }) =>
            !existencia.alcanzaPara(detalle.cantidad),
        )
        .map(({ detalle, existencia }) => ({
          productoId: detalle.productoId,
          solicitado: detalle.cantidad,
          disponible: existencia.getDisponible(),
        }));
      if (faltantes.length > 0) {
        throw new InventarioInsuficiente(faltantes); // ROLLBACK: no queda nada reservado
      }

      // 5. Reservar, dejar un movimiento RESERVA por renglón, guardar estado e historial.
      for (const { detalle, existencia } of renglones) {
        existencia.reservar(detalle.cantidad);
        await this.existencias.guardar(existencia);
        await this.movimientos.registrar({
          productoId: detalle.productoId,
          tipo: 'RESERVA',
          cantidad: detalle.cantidad,
          solicitudId: id,
          claveIdempotencia: null,
          nota: null,
        });
      }
      await this.solicitudes.guardarEstado(solicitud);
      await this.solicitudes.registrarCambioDeEstado(
        id,
        estadoAnterior,
        solicitud.getEstado(),
      );
      // 6. Al salir sin error se hace COMMIT y se sueltan los bloqueos.
    });

    return this.obtenerSolicitud.execute(id);
  }
}
