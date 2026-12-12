import {
  Body,
  Controller,
  Get,
  INestApplication,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsInt,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import {
  ErrorDeDominio,
  NoEncontrado,
} from '../src/comun/dominio/errores/error-de-dominio';
import { configurarApp } from '../src/comun/infraestructura/config/configurar-app';

// Controlador que solo existe en esta prueba: todavía no hay endpoints de negocio,
// así que este simula uno para recorrer la cadena completa
// petición → ValidationPipe → controlador → error → FiltroDeErrores → respuesta.

class RenglonDePrueba {
  @IsInt()
  productoId: number;

  @IsInt()
  @IsPositive()
  cantidad: number;
}

class SolicitudDePrueba {
  @IsString()
  cliente: string;

  @ValidateNested({ each: true })
  @Type(() => RenglonDePrueba)
  @ArrayMinSize(1)
  renglones: RenglonDePrueba[];
}

class TransicionDePrueba extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'TRANSICION_INVALIDA';

  constructor() {
    super('La solicitud ya está Confirmada.');
  }
}

@Controller('prueba')
class ControladorDePrueba {
  @Post()
  crear(@Body() cuerpo: SolicitudDePrueba) {
    return { recibido: cuerpo instanceof SolicitudDePrueba };
  }

  @Get('no-existe/:id')
  noExiste(@Param('id', ParseIntPipe) id: number) {
    throw new NoEncontrado('la solicitud', id);
  }

  @Post('confirmar')
  confirmar() {
    throw new TransicionDePrueba();
  }
}

describe('Validación y errores (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ControladorDePrueba],
    }).compile();

    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => request(app.getHttpServer());

  it('acepta un cuerpo válido y lo convierte en instancia del DTO', () => {
    return servidor()
      .post('/api/v1/prueba')
      .send({ cliente: 'ACME', renglones: [{ productoId: 1, cantidad: 3 }] })
      .expect(201)
      .expect({ recibido: true });
  });

  it('responde 400 indicando el campo anidado inválido', async () => {
    const respuesta = await servidor()
      .post('/api/v1/prueba')
      .send({ cliente: 'ACME', renglones: [{ productoId: 1, cantidad: 0 }] })
      .expect(400);

    expect(respuesta.body).toMatchObject({
      statusCode: 400,
      codigo: 'DATOS_INVALIDOS',
      detalles: [{ campo: 'renglones.0.cantidad' }],
    });
  });

  it('responde 400 si llegan propiedades que el DTO no declara', async () => {
    const respuesta = await servidor()
      .post('/api/v1/prueba')
      .send({
        cliente: 'ACME',
        renglones: [{ productoId: 1, cantidad: 1 }],
        estado: 'DESPACHADA',
      })
      .expect(400);

    expect(respuesta.body.detalles).toEqual([
      { campo: 'estado', problemas: [expect.any(String)] },
    ]);
  });

  it('responde 400 si el JSON está mal formado', async () => {
    const respuesta = await servidor()
      .post('/api/v1/prueba')
      .set('Content-Type', 'application/json')
      .send('{"cliente": ')
      .expect(400);

    expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
  });

  it('traduce NoEncontrado a 404', () => {
    return servidor().get('/api/v1/prueba/no-existe/42').expect(404).expect({
      statusCode: 404,
      codigo: 'NO_ENCONTRADO',
      mensaje: 'No existe la solicitud con id 42.',
    });
  });

  it('traduce un error de dominio de conflicto a 409', () => {
    return servidor().post('/api/v1/prueba/confirmar').expect(409).expect({
      statusCode: 409,
      codigo: 'TRANSICION_INVALIDA',
      mensaje: 'La solicitud ya está Confirmada.',
    });
  });

  it('responde 404 con la misma forma en una ruta inexistente', async () => {
    const respuesta = await servidor().get('/api/v1/no-hay-nada').expect(404);
    expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');
  });
});
