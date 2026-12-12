import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';
import {
  CategoriaDeError,
  ErrorDeDominio,
} from '../../dominio/errores/error-de-dominio';
import { EntradaInvalida } from '../excepciones/entrada-invalida';
import { RespuestaError } from '../dto/respuesta-error';

const ESTADO_POR_CATEGORIA: Record<CategoriaDeError, HttpStatus> = {
  VALIDACION: HttpStatus.BAD_REQUEST,
  NO_ENCONTRADO: HttpStatus.NOT_FOUND,
  CONFLICTO: HttpStatus.CONFLICT,
};

const CODIGO_POR_ESTADO_HTTP: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'DATOS_INVALIDOS',
  [HttpStatus.NOT_FOUND]: 'NO_ENCONTRADO',
  [HttpStatus.CONFLICT]: 'CONFLICTO',
};

// Códigos de error de PostgreSQL que significan "los datos chocan con el estado
// actual de la base". https://www.postgresql.org/docs/current/errcodes-appendix.html
const CONFLICTOS_POSTGRES: Record<string, string> = {
  '23505': 'Ya existe un registro con esos datos.', // unique_violation
  '23514': 'La operación dejaría datos inconsistentes.', // check_violation
  '23503': 'La operación hace referencia a datos que no existen.', // foreign_key_violation
  '40P01': 'La operación chocó con otra simultánea. Inténtalo de nuevo.', // deadlock_detected
  '40001': 'La operación chocó con otra simultánea. Inténtalo de nuevo.', // serialization_failure
};

/**
 * Traduce cualquier error a una RespuestaError con el código HTTP correcto
 * (tabla «Errores de dominio y códigos HTTP» en docs/diagramas/arquitectura.md).
 *
 * - Error de dominio  → 400, 404 o 409 según su categoría.
 * - Error HTTP de NestJS (validación, ruta inexistente) → su propio código.
 * - Violación de CHECK, UNIQUE o FK en PostgreSQL → 409. No debería llegar si el
 *   dominio funciona, pero la base es la última defensa (ADR-0002).
 * - Cualquier otro → 500 sin detalles internos; el detalle queda en el log.
 */
@Catch()
export class FiltroDeErrores implements ExceptionFilter {
  private readonly logger = new Logger(FiltroDeErrores.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const respuesta = this.traducir(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(respuesta.statusCode)
      .json(respuesta);
  }

  private traducir(error: unknown): RespuestaError {
    if (error instanceof ErrorDeDominio) {
      return {
        statusCode: ESTADO_POR_CATEGORIA[error.categoria],
        codigo: error.codigo,
        mensaje: error.message,
        detalles: error.detalles,
      };
    }

    if (error instanceof EntradaInvalida) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        codigo: 'DATOS_INVALIDOS',
        mensaje: error.message,
        detalles: error.campos,
      };
    }

    if (error instanceof HttpException) {
      const statusCode = error.getStatus();
      return {
        statusCode,
        codigo: CODIGO_POR_ESTADO_HTTP[statusCode] ?? 'ERROR_HTTP',
        mensaje: error.message,
      };
    }

    const codigoPostgres = this.codigoPostgres(error);
    if (codigoPostgres && CONFLICTOS_POSTGRES[codigoPostgres]) {
      this.logger.warn(
        `Conflicto de datos en PostgreSQL (${codigoPostgres}): ${(error as Error).message}`,
      );
      return {
        statusCode: HttpStatus.CONFLICT,
        codigo: 'CONFLICTO_DE_DATOS',
        mensaje: CONFLICTOS_POSTGRES[codigoPostgres],
      };
    }

    this.logger.error(
      'Error inesperado',
      error instanceof Error ? error.stack : String(error),
    );
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Ocurrió un error inesperado.',
    };
  }

  private codigoPostgres(error: unknown): string | undefined {
    if (!(error instanceof QueryFailedError)) return undefined;
    const driverError = error.driverError as { code?: unknown } | undefined;
    return typeof driverError?.code === 'string' ? driverError.code : undefined;
  }
}
