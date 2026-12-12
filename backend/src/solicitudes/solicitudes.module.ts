import { Module } from '@nestjs/common';
import { InventarioModule } from '../inventario/inventario.module';
import { ActualizarDetallesService } from './aplicacion/servicios/comandos/actualizar-detalles.service';
import { CrearSolicitudService } from './aplicacion/servicios/comandos/crear-solicitud.service';
import { ListarSolicitudesService } from './aplicacion/servicios/consultas/listar-solicitudes.service';
import { ObtenerSolicitudService } from './aplicacion/servicios/consultas/obtener-solicitud.service';
import { SOLICITUD_REPOSITORIO } from './dominio/repositorio/solicitud-repositorio.interface';
import { SolicitudesController } from './infraestructura/controlador/solicitudes.controller';
import { SolicitudRepositorio } from './infraestructura/repositorio/solicitud.repositorio';

@Module({
  // Para comprobar que los productos de los renglones existen.
  imports: [InventarioModule],
  controllers: [SolicitudesController],
  providers: [
    CrearSolicitudService,
    ActualizarDetallesService,
    ListarSolicitudesService,
    ObtenerSolicitudService,
    { provide: SOLICITUD_REPOSITORIO, useClass: SolicitudRepositorio },
  ],
})
export class SolicitudesModule {}
