import { Inject, Injectable } from '@nestjs/common';
import {
  DASHBOARD_REPOSITORIO,
  type IDashboardRepositorio,
} from '../../../dominio/repositorio/dashboard-repositorio.interface';
import { DashboardRespuesta } from '../../dto/respuesta/dashboard-respuesta.dto';

/** Cuántos movimientos recientes se muestran (D-10). */
export const CANTIDAD_ULTIMOS_MOVIMIENTOS = 10;

/** CU-09: los indicadores clave en una sola respuesta (RF-12). */
@Injectable()
export class ObtenerDashboardService {
  constructor(
    @Inject(DASHBOARD_REPOSITORIO)
    private readonly dashboard: IDashboardRepositorio,
  ) {}

  async execute(): Promise<DashboardRespuesta> {
    // Las cinco consultas son independientes: se lanzan a la vez.
    const [
      totalProductos,
      solicitudesPendientes,
      solicitudesDespachadas,
      productosSinDisponibilidad,
      ultimosMovimientos,
    ] = await Promise.all([
      this.dashboard.contarProductos(),
      this.dashboard.contarSolicitudes('CONFIRMADA'),
      this.dashboard.contarSolicitudes('DESPACHADA'),
      this.dashboard.productosSinDisponibilidad(),
      this.dashboard.ultimosMovimientos(CANTIDAD_ULTIMOS_MOVIMIENTOS),
    ]);

    return {
      totalProductos,
      solicitudesPendientes,
      solicitudesDespachadas,
      productosSinDisponibilidad,
      ultimosMovimientos,
    };
  }
}
