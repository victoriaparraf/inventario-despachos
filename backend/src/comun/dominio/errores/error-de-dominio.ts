/**
 * Categoría de un error de dominio. El dominio dice QUÉ pasó, no qué código HTTP
 * corresponde: esa traducción la hace el filtro de la capa http (ADR-0001).
 */
export type CategoriaDeError = 'VALIDACION' | 'NO_ENCONTRADO' | 'CONFLICTO';

/**
 * Base de todos los errores de reglas de negocio.
 * No depende de NestJS ni de TypeORM, para que el dominio se pueda probar solo.
 *
 * Cada módulo define sus errores concretos extendiendo esta clase
 * (por ejemplo, TransicionInvalida en solicitudes o InventarioInsuficiente en inventario).
 */
export abstract class ErrorDeDominio extends Error {
  /** Qué tipo de problema es; decide el código HTTP. */
  abstract readonly categoria: CategoriaDeError;

  /** Identificador estable para el cliente, por ejemplo 'TRANSICION_INVALIDA'. */
  abstract readonly codigo: string;

  /** Datos extra para el cliente, por ejemplo qué productos no alcanzan. */
  readonly detalles?: unknown;

  protected constructor(mensaje: string, detalles?: unknown) {
    super(mensaje);
    this.name = new.target.name;
    this.detalles = detalles;
  }
}

/** Un recurso pedido por id no existe. Lo usan todos los módulos. */
export class NoEncontrado extends ErrorDeDominio {
  readonly categoria = 'NO_ENCONTRADO';
  readonly codigo = 'NO_ENCONTRADO';

  constructor(recurso: string, id: string | number) {
    super(`No existe ${recurso} con id ${id}.`);
  }
}
