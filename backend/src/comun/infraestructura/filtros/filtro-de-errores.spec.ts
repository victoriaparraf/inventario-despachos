import {
  ArgumentsHost,
  ForbiddenException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import {
  ErrorDeDominio,
  NoEncontrado,
} from '../../dominio/errores/error-de-dominio';
import { EntradaInvalida } from '../excepciones/entrada-invalida';
import { FiltroDeErrores } from './filtro-de-errores';

class ConflictoDePrueba extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'CONFLICTO_DE_PRUEBA';

  constructor() {
    super('Choca con el estado actual.', { estadoActual: 'CONFIRMADA' });
  }
}

class ValidacionDePrueba extends ErrorDeDominio {
  readonly categoria = 'VALIDACION';
  readonly codigo = 'SIN_RENGLONES';

  constructor() {
    super('La solicitud no tiene renglones.');
  }
}

function errorDePostgres(code: string): QueryFailedError {
  return new QueryFailedError(
    'UPDATE ...',
    [],
    Object.assign(new Error('pg'), { code }),
  );
}

/** Ejecuta el filtro y devuelve el código HTTP y el cuerpo que habría respondido. */
function responder(error: unknown) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const host = {
    switchToHttp: () => ({ getResponse: () => res }),
  } as unknown as ArgumentsHost;

  new FiltroDeErrores().catch(error, host);

  return {
    status: res.status.mock.calls[0][0] as number,
    cuerpo: res.json.mock.calls[0][0] as Record<string, unknown>,
  };
}

describe('FiltroDeErrores', () => {
  beforeAll(() => {
    // Los casos 409 de la base y 500 escriben en el log; aquí no hace falta verlo.
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterAll(() => jest.restoreAllMocks());

  it('traduce un error de dominio de conflicto a 409 con sus detalles', () => {
    expect(responder(new ConflictoDePrueba())).toEqual({
      status: 409,
      cuerpo: {
        statusCode: 409,
        codigo: 'CONFLICTO_DE_PRUEBA',
        mensaje: 'Choca con el estado actual.',
        detalles: { estadoActual: 'CONFIRMADA' },
      },
    });
  });

  it('traduce un error de dominio de validación a 400', () => {
    const { status, cuerpo } = responder(new ValidacionDePrueba());
    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('SIN_RENGLONES');
  });

  it('traduce NoEncontrado a 404', () => {
    const { status, cuerpo } = responder(new NoEncontrado('el producto', 7));
    expect(status).toBe(404);
    expect(cuerpo).toMatchObject({
      codigo: 'NO_ENCONTRADO',
      mensaje: 'No existe el producto con id 7.',
    });
  });

  it('responde 400 con los campos inválidos', () => {
    const campos = [{ campo: 'cantidad', problemas: ['debe ser mayor que 0'] }];
    expect(responder(new EntradaInvalida(campos)).cuerpo).toMatchObject({
      statusCode: 400,
      codigo: 'DATOS_INVALIDOS',
      detalles: campos,
    });
  });

  it('respeta el código de los errores HTTP de NestJS', () => {
    expect(responder(new NotFoundException()).cuerpo.codigo).toBe(
      'NO_ENCONTRADO',
    );
    expect(responder(new ForbiddenException()).status).toBe(403);
  });

  it.each(['23505', '23514', '23503', '40P01'])(
    'traduce el error %s de PostgreSQL a 409',
    (code) => {
      const { status, cuerpo } = responder(errorDePostgres(code));
      expect(status).toBe(409);
      expect(cuerpo.codigo).toBe('CONFLICTO_DE_DATOS');
    },
  );

  it('responde 500 sin filtrar detalles internos ante un error inesperado', () => {
    const { status, cuerpo } = responder(new Error('contraseña=secreta'));
    expect(status).toBe(500);
    expect(cuerpo).toEqual({
      statusCode: 500,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Ocurrió un error inesperado.',
    });
  });

  it('responde 500 ante un error de PostgreSQL que no es un conflicto', () => {
    expect(responder(errorDePostgres('42P01')).status).toBe(500);
  });
});
