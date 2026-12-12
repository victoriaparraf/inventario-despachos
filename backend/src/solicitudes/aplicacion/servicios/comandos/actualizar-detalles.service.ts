import { Inject, Injectable } from '@nestjs/common';
import { NoEncontrado } from '../../../../comun/dominio/errores/error-de-dominio';
import { Transacciones } from '../../../../comun/infraestructura/database/transacciones';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../../inventario/dominio/repositorio/producto-repositorio.interface';
import {
  type ISolicitudRepositorio,
  SOLICITUD_REPOSITORIO,
} from '../../../dominio/repositorio/solicitud-repositorio.interface';
import { ActualizarDetallesDatos } from '../../dto/entrada/actualizar-detalles-datos.dto';
import { SolicitudDetalleRespuesta } from '../../dto/respuesta/solicitud-detalle-respuesta.dto';
import { comprobarQueLosProductosExisten } from '../comprobar-productos';
import { ObtenerSolicitudService } from '../consultas/obtener-solicitud.service';

/** CU-04: reemplazar los renglones de un borrador. Solo en BORRADOR (D-01). */
@Injectable()
export class ActualizarDetallesService {
  constructor(
    private readonly transacciones: Transacciones,
    @Inject(SOLICITUD_REPOSITORIO)
    private readonly solicitudes: ISolicitudRepositorio,
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
    private readonly obtenerSolicitud: ObtenerSolicitudService,
  ) {}

  async execute(
    datos: ActualizarDetallesDatos,
  ): Promise<SolicitudDetalleRespuesta> {
    await this.transacciones.ejecutar(async () => {
      // Se bloquea la solicitud: si alguien la está confirmando en este momento,
      // esta edición espera y después ve que ya no es un borrador.
      const solicitud = await this.solicitudes.obtenerParaActualizar(
        datos.solicitudId,
      );
      if (!solicitud) {
        throw new NoEncontrado('la solicitud', datos.solicitudId);
      }

      solicitud.reemplazarDetalles(datos.detalles); // 409 si no es borrador; 400 si los renglones no sirven
      await comprobarQueLosProductosExisten(this.productos, datos.detalles);
      await this.solicitudes.guardarDetalles(solicitud);
    });

    return this.obtenerSolicitud.execute(datos.solicitudId);
  }
}
