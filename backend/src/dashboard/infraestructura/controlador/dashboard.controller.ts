import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardRespuesta } from '../../aplicacion/dto/respuesta/dashboard-respuesta.dto';
import { ObtenerDashboardService } from '../../aplicacion/servicios/consultas/obtener-dashboard.service';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly obtenerDashboardService: ObtenerDashboardService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Indicadores de la operación (CU-09)',
    description:
      'Total de productos, solicitudes pendientes de despacho (confirmadas) y despachadas, productos sin disponibilidad y últimos 10 movimientos.',
  })
  @ApiOkResponse({ type: DashboardRespuesta })
  obtener(): Promise<DashboardRespuesta> {
    return this.obtenerDashboardService.execute();
  }
}
