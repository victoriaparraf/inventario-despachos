import { Module } from '@nestjs/common';
import { InventarioModule } from '../inventario/inventario.module';
import { ActualizarDetallesService } from './aplicacion/servicios/comandos/actualizar-detalles.service';
import { CancelarSolicitudService } from './aplicacion/servicios/comandos/cancelar-solicitud.service';
import { ConfirmarSolicitudService } from './aplicacion/servicios/comandos/confirmar-solicitud.service';
import { DespacharSolicitudService } from './aplicacion/servicios/comandos/despachar-solicitud.service';
import { CrearSolicitudService } from './aplicacion/servicios/comandos/crear-solicitud.service';
import { ListarSolicitudesService } from './aplicacion/servicios/consultas/listar-solicitudes.service';
import { ObtenerSolicitudService } from './aplicacion/servicios/consultas/obtener-solicitud.service';
import { SOLICITUD_REPOSITORIO } from './dominio/repositorio/solicitud-repositorio.interface';
import { SolicitudesController } from './infraestructura/controlador/solicitudes.controller';
import { SolicitudRepositorio } from './infraestructura/repositorio/solicitud.repositorio';

@Module({
  // Para comprobar productos y para reservar, liberar y despachar existencias.
  imports: [InventarioModule],
  controllers: [SolicitudesController],
  providers: [
    CrearSolicitudService,
    ActualizarDetallesService,
    ConfirmarSolicitudService,
    CancelarSolicitudService,
    DespacharSolicitudService,
    ListarSolicitudesService,
    ObtenerSolicitudService,
    { provide: SOLICITUD_REPOSITORIO, useClass: SolicitudRepositorio },
  ],
})
export class SolicitudesModule {}
