import { Module } from '@nestjs/common';
import { ObtenerDashboardService } from './aplicacion/servicios/consultas/obtener-dashboard.service';
import { DASHBOARD_REPOSITORIO } from './dominio/repositorio/dashboard-repositorio.interface';
import { DashboardController } from './infraestructura/controlador/dashboard.controller';
import { DashboardRepositorio } from './infraestructura/repositorio/dashboard.repositorio';

@Module({
  controllers: [DashboardController],
  providers: [
    ObtenerDashboardService,
    { provide: DASHBOARD_REPOSITORIO, useClass: DashboardRepositorio },
  ],
})
export class DashboardModule {}
