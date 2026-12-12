import { Inject, Injectable } from '@nestjs/common';
import { Transacciones } from '../../../../comun/infraestructura/database/transacciones';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../../inventario/dominio/repositorio/producto-repositorio.interface';
import { Solicitud } from '../../../dominio/entidades/solicitud';
import {
  type ISolicitudRepositorio,
  SOLICITUD_REPOSITORIO,
} from '../../../dominio/repositorio/solicitud-repositorio.interface';
import { CrearSolicitudDatos } from '../../dto/entrada/crear-solicitud-datos.dto';
import { SolicitudDetalleRespuesta } from '../../dto/respuesta/solicitud-detalle-respuesta.dto';
import { comprobarQueLosProductosExisten } from '../comprobar-productos';
import { ObtenerSolicitudService } from '../consultas/obtener-solicitud.service';

/**
 * CU-04: crear una solicitud en BORRADOR.
 * No toca el inventario (RN-02): reservar ocurre al confirmar.
 */
@Injectable()
export class CrearSolicitudService {
  constructor(
    private readonly transacciones: Transacciones,
    @Inject(SOLICITUD_REPOSITORIO)
    private readonly solicitudes: ISolicitudRepositorio,
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
    private readonly obtenerSolicitud: ObtenerSolicitudService,
  ) {}

  async execute(
    datos: CrearSolicitudDatos,
  ): Promise<SolicitudDetalleRespuesta> {
    Solicitud.validarDetalles(datos.detalles);
    await comprobarQueLosProductosExisten(this.productos, datos.detalles);

    // La solicitud, sus renglones y la primera fila del historial se guardan juntos.
    const id = await this.transacciones.ejecutar(async () => {
      const nuevaId = await this.solicitudes.crear(datos);
      await this.solicitudes.registrarCambioDeEstado(nuevaId, null, 'BORRADOR');
      return nuevaId;
    });

    return this.obtenerSolicitud.execute(id);
  }
}
