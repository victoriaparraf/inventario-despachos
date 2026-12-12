import {
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { RespuestaError } from '../../../comun/infraestructura/dto/respuesta-error';
import { EntradaInvalida } from '../../../comun/infraestructura/excepciones/entrada-invalida';
import { EntradaRegistradaRespuesta } from '../../aplicacion/dto/respuesta/entrada-registrada-respuesta.dto';
import { MovimientoRespuesta } from '../../aplicacion/dto/respuesta/movimiento-respuesta.dto';
import { ProductoRespuesta } from '../../aplicacion/dto/respuesta/producto-respuesta.dto';
import { RegistrarEntradaService } from '../../aplicacion/servicios/comandos/registrar-entrada.service';
import { BuscarProductosService } from '../../aplicacion/servicios/consultas/buscar-productos.service';
import { ListarMovimientosService } from '../../aplicacion/servicios/consultas/listar-movimientos.service';
import { ObtenerProductoService } from '../../aplicacion/servicios/consultas/obtener-producto.service';
import { BuscarProductosDto } from '../dto/buscar-productos.dto';
import { RegistrarEntradaDto } from '../dto/registrar-entrada.dto';

const LARGO_MAXIMO_CLAVE = 64;

@ApiTags('productos')
@Controller('productos')
export class ProductosController {
  constructor(
    private readonly buscarProductosService: BuscarProductosService,
    private readonly obtenerProductoService: ObtenerProductoService,
    private readonly listarMovimientosService: ListarMovimientosService,
    private readonly registrarEntradaService: RegistrarEntradaService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Busca productos por nombre o código (CU-01)' })
  @ApiOkResponse({ type: ProductoRespuesta, isArray: true })
  buscar(@Query() query: BuscarProductosDto): Promise<ProductoRespuesta[]> {
    return this.buscarProductosService.execute(query.busqueda);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Detalle de un producto con sus cantidades (CU-01)',
  })
  @ApiOkResponse({ type: ProductoRespuesta })
  @ApiNotFoundResponse({ type: RespuestaError })
  obtener(@Param('id', ParseUUIDPipe) id: string): Promise<ProductoRespuesta> {
    return this.obtenerProductoService.execute(id);
  }

  @Get(':id/movimientos')
  @ApiOperation({
    summary:
      'Historial de movimientos de un producto, del más reciente al más antiguo (CU-03)',
  })
  @ApiOkResponse({ type: MovimientoRespuesta, isArray: true })
  @ApiNotFoundResponse({ type: RespuestaError })
  movimientos(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MovimientoRespuesta[]> {
    return this.listarMovimientosService.execute(id);
  }

  @Post(':id/entradas')
  @ApiOperation({
    summary: 'Registra una entrada de mercancía (CU-02)',
    description:
      'Sube el físico y deja un movimiento ENTRADA. Si la misma Idempotency-Key llega otra vez, ' +
      'no registra nada nuevo y devuelve la entrada original con 200 (RN-10).',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: `Identificador único del envío, de hasta ${LARGO_MAXIMO_CLAVE} caracteres. El frontend lo genera al abrir el formulario.`,
  })
  @ApiCreatedResponse({
    type: EntradaRegistradaRespuesta,
    description: 'Entrada registrada',
  })
  @ApiOkResponse({
    type: EntradaRegistradaRespuesta,
    description:
      'La clave ya existía: se devuelve la entrada original sin registrar otra',
  })
  @ApiBadRequestResponse({ type: RespuestaError })
  @ApiNotFoundResponse({ type: RespuestaError })
  @ApiConflictResponse({
    type: RespuestaError,
    description: 'La clave ya se usó en otro producto',
  })
  async registrarEntrada(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') clave: string | undefined,
    @Body() cuerpo: RegistrarEntradaDto,
    @Res({ passthrough: true }) respuestaHttp: Response,
  ): Promise<EntradaRegistradaRespuesta> {
    const claveIdempotencia = validarClave(clave);

    const { respuesta, esNueva } = await this.registrarEntradaService.execute({
      productoId: id,
      cantidad: cuerpo.cantidad,
      nota: cuerpo.nota ?? null,
      claveIdempotencia,
    });

    respuestaHttp.status(esNueva ? HttpStatus.CREATED : HttpStatus.OK);
    return respuesta;
  }
}

/** La cabecera es obligatoria: sin ella no se podría detectar un envío repetido. */
function validarClave(clave: string | undefined): string {
  const limpia = clave?.trim() ?? '';
  if (limpia.length === 0 || limpia.length > LARGO_MAXIMO_CLAVE) {
    throw new EntradaInvalida([
      {
        campo: 'Idempotency-Key',
        problemas: [
          `La cabecera Idempotency-Key es obligatoria y debe tener entre 1 y ${LARGO_MAXIMO_CLAVE} caracteres.`,
        ],
      },
    ]);
  }
  return limpia;
}
