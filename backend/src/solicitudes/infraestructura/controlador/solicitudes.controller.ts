import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RespuestaError } from '../../../comun/infraestructura/dto/respuesta-error';
import { SolicitudDetalleRespuesta } from '../../aplicacion/dto/respuesta/solicitud-detalle-respuesta.dto';
import { SolicitudResumenRespuesta } from '../../aplicacion/dto/respuesta/solicitud-resumen-respuesta.dto';
import { ActualizarDetallesService } from '../../aplicacion/servicios/comandos/actualizar-detalles.service';
import { CancelarSolicitudService } from '../../aplicacion/servicios/comandos/cancelar-solicitud.service';
import { ConfirmarSolicitudService } from '../../aplicacion/servicios/comandos/confirmar-solicitud.service';
import { DespacharSolicitudService } from '../../aplicacion/servicios/comandos/despachar-solicitud.service';
import { CrearSolicitudService } from '../../aplicacion/servicios/comandos/crear-solicitud.service';
import { ListarSolicitudesService } from '../../aplicacion/servicios/consultas/listar-solicitudes.service';
import { ObtenerSolicitudService } from '../../aplicacion/servicios/consultas/obtener-solicitud.service';
import { ActualizarDetallesDto } from '../dto/actualizar-detalles.dto';
import { CrearSolicitudDto } from '../dto/crear-solicitud.dto';
import { ListarSolicitudesDto } from '../dto/listar-solicitudes.dto';

@ApiTags('solicitudes')
@Controller('solicitudes')
export class SolicitudesController {
  constructor(
    private readonly crearSolicitudService: CrearSolicitudService,
    private readonly actualizarDetallesService: ActualizarDetallesService,
    private readonly confirmarSolicitudService: ConfirmarSolicitudService,
    private readonly cancelarSolicitudService: CancelarSolicitudService,
    private readonly despacharSolicitudService: DespacharSolicitudService,
    private readonly listarSolicitudesService: ListarSolicitudesService,
    private readonly obtenerSolicitudService: ObtenerSolicitudService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Crea una solicitud en Borrador (CU-04)',
    description:
      'No toca el inventario (RN-02). Un producto solo puede aparecer una vez.',
  })
  @ApiCreatedResponse({ type: SolicitudDetalleRespuesta })
  @ApiBadRequestResponse({ type: RespuestaError })
  crear(@Body() cuerpo: CrearSolicitudDto): Promise<SolicitudDetalleRespuesta> {
    return this.crearSolicitudService.execute({
      solicitante: cuerpo.solicitante.trim(),
      observaciones: cuerpo.observaciones ?? null,
      detalles: cuerpo.detalles ?? [],
    });
  }

  @Put(':id/detalles')
  @ApiOperation({
    summary: 'Reemplaza los renglones de un Borrador (CU-04)',
    description: 'Solo se puede editar una solicitud en Borrador (D-01).',
  })
  @ApiOkResponse({ type: SolicitudDetalleRespuesta })
  @ApiBadRequestResponse({ type: RespuestaError })
  @ApiNotFoundResponse({ type: RespuestaError })
  @ApiConflictResponse({
    type: RespuestaError,
    description: 'La solicitud ya no está en Borrador',
  })
  actualizarDetalles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: ActualizarDetallesDto,
  ): Promise<SolicitudDetalleRespuesta> {
    return this.actualizarDetallesService.execute({
      solicitudId: id,
      detalles: cuerpo.detalles,
    });
  }

  @Post(':id/confirmar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirma un Borrador y reserva su mercancía (CU-05)',
    description:
      'Todo o nada (RN-07): si un producto no alcanza responde 409 con los faltantes y no reserva ninguno.',
  })
  @ApiOkResponse({ type: SolicitudDetalleRespuesta })
  @ApiBadRequestResponse({
    type: RespuestaError,
    description: 'La solicitud no tiene renglones',
  })
  @ApiNotFoundResponse({ type: RespuestaError })
  @ApiConflictResponse({
    type: RespuestaError,
    description: 'No es un Borrador, o no hay disponible suficiente',
  })
  confirmar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SolicitudDetalleRespuesta> {
    return this.confirmarSolicitudService.execute(id);
  }

  @Post(':id/cancelar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancela una solicitud (CU-06)',
    description:
      'Si estaba Confirmada libera lo reservado (RN-04); si era Borrador no toca el inventario.',
  })
  @ApiOkResponse({ type: SolicitudDetalleRespuesta })
  @ApiNotFoundResponse({ type: RespuestaError })
  @ApiConflictResponse({
    type: RespuestaError,
    description: 'Ya está Cancelada o Despachada',
  })
  cancelar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SolicitudDetalleRespuesta> {
    return this.cancelarSolicitudService.execute(id);
  }

  @Post(':id/despachar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Despacha una solicitud Confirmada (CU-07)',
    description:
      'Bajan físico y reservado (RN-05). Repetirlo responde 409 sin descontar otra vez (RN-10).',
  })
  @ApiOkResponse({ type: SolicitudDetalleRespuesta })
  @ApiNotFoundResponse({ type: RespuestaError })
  @ApiConflictResponse({
    type: RespuestaError,
    description: 'No está Confirmada (incluye ya despachada)',
  })
  despachar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SolicitudDetalleRespuesta> {
    return this.despacharSolicitudService.execute(id);
  }

  @Get()
  @ApiOperation({
    summary: 'Lista solicitudes, opcionalmente por estado (CU-08)',
  })
  @ApiOkResponse({ type: SolicitudResumenRespuesta, isArray: true })
  @ApiBadRequestResponse({ type: RespuestaError })
  listar(
    @Query() query: ListarSolicitudesDto,
  ): Promise<SolicitudResumenRespuesta[]> {
    return this.listarSolicitudesService.execute(query.estado);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Detalle de una solicitud con renglones e historial de estados (CU-08)',
  })
  @ApiOkResponse({ type: SolicitudDetalleRespuesta })
  @ApiNotFoundResponse({ type: RespuestaError })
  obtener(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SolicitudDetalleRespuesta> {
    return this.obtenerSolicitudService.execute(id);
  }
}
