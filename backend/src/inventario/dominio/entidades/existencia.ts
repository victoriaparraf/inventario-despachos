import { CantidadInvalida } from '../errores/cantidad-invalida';
import { InventarioInconsistente } from '../errores/inventario-inconsistente';
import { InventarioInsuficiente } from '../errores/inventario-insuficiente';

/**
 * Cuánto hay de un producto y qué se puede hacer con esas cantidades.
 * Aquí vive toda la aritmética del inventario (DD-01, RN-01 a RN-05).
 *
 * Es una clase simple: no sabe de NestJS ni de TypeORM. El repositorio la arma
 * a partir de la tabla `existencia` y guarda de vuelta sus cantidades.
 */
export class Existencia {
  constructor(
    readonly id: string,
    readonly productoId: string,
    private fisico: number,
    private reservado: number,
  ) {}

  getFisico(): number {
    return this.fisico;
  }

  getReservado(): number {
    return this.reservado;
  }

  /** Lo que se puede reservar todavía. Se calcula, no se guarda (DD-01). */
  getDisponible(): number {
    return this.fisico - this.reservado;
  }

  alcanzaPara(cantidad: number): boolean {
    return cantidad <= this.getDisponible();
  }

  /** Llega mercancía (RF-03): sube el físico. */
  recibir(cantidad: number): void {
    validarCantidad(cantidad);
    this.fisico += cantidad;
  }

  /** Se confirma una solicitud (RN-03): sube el reservado, si alcanza el disponible (RN-01). */
  reservar(cantidad: number): void {
    validarCantidad(cantidad);
    if (!this.alcanzaPara(cantidad)) {
      throw new InventarioInsuficiente([
        {
          productoId: this.productoId,
          solicitado: cantidad,
          disponible: this.getDisponible(),
        },
      ]);
    }
    this.reservado += cantidad;
  }

  /** Se cancela una solicitud confirmada (RN-04): baja el reservado. */
  liberar(cantidad: number): void {
    validarCantidad(cantidad);
    if (cantidad > this.reservado) {
      throw new InventarioInconsistente(
        `No se pueden liberar ${cantidad} unidades: solo hay ${this.reservado} reservadas.`,
      );
    }
    this.reservado -= cantidad;
  }

  /** Se despacha una solicitud (RN-05): bajan físico y reservado; el disponible no cambia. */
  despachar(cantidad: number): void {
    validarCantidad(cantidad);
    if (cantidad > this.reservado) {
      throw new InventarioInconsistente(
        `No se pueden despachar ${cantidad} unidades: solo hay ${this.reservado} reservadas.`,
      );
    }
    this.fisico -= cantidad;
    this.reservado -= cantidad;
  }
}

function validarCantidad(cantidad: number): void {
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new CantidadInvalida(cantidad);
  }
}
