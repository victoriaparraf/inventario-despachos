import { EstadoSolicitud } from '../enums/estado-solicitud';
import { DetallesInvalidos } from '../errores/detalles-invalidos';
import { SolicitudNoEditable } from '../errores/solicitud-no-editable';
import { SolicitudSinRenglones } from '../errores/solicitud-sin-renglones';
import { TransicionInvalida } from '../errores/transicion-invalida';

/** Un renglón: qué producto y cuántas unidades. */
export interface DetalleSolicitud {
  productoId: string;
  cantidad: number;
}

/**
 * Transiciones permitidas (DD-02, diagrama de estados). Es el único lugar donde se definen:
 * si mañana hay un estado nuevo, se agrega aquí.
 * CANCELADA y DESPACHADA no tienen salida: son finales (RN-06, D-15).
 */
const TRANSICIONES: Record<EstadoSolicitud, EstadoSolicitud[]> = {
  BORRADOR: ['CONFIRMADA', 'CANCELADA'],
  CONFIRMADA: ['CANCELADA', 'DESPACHADA'],
  CANCELADA: [],
  DESPACHADA: [],
};

/**
 * Una solicitud de despacho y lo que se puede hacer con ella (DD-02).
 * Aquí viven las reglas de la solicitud: qué renglones son válidos, cuándo se puede
 * editar y qué cambios de estado se permiten.
 *
 * Lo que pasa con el inventario en cada cambio (reservar, liberar, despachar) lo
 * hace la entidad Existencia; el servicio coordina las dos.
 *
 * Es una clase simple: no sabe de NestJS ni de TypeORM. El repositorio la arma a
 * partir de las tablas `solicitud_despacho` y `detalle_solicitud`.
 */
export class Solicitud {
  constructor(
    readonly id: string,
    readonly codigo: string,
    private estado: EstadoSolicitud,
    private detalles: DetalleSolicitud[],
  ) {}

  getEstado(): EstadoSolicitud {
    return this.estado;
  }

  getDetalles(): DetalleSolicitud[] {
    return [...this.detalles];
  }

  /** BORRADOR → CONFIRMADA (CU-05). Hace falta al menos un renglón. */
  confirmar(): void {
    this.validarTransicion('CONFIRMADA');
    if (this.detalles.length === 0) {
      throw new SolicitudSinRenglones();
    }
    this.estado = 'CONFIRMADA';
  }

  /** BORRADOR o CONFIRMADA → CANCELADA (CU-06). */
  cancelar(): void {
    this.validarTransicion('CANCELADA');
    this.estado = 'CANCELADA';
  }

  /** CONFIRMADA → DESPACHADA (CU-07). Despachar un borrador da 409: primero hay que reservar. */
  despachar(): void {
    this.validarTransicion('DESPACHADA');
    this.estado = 'DESPACHADA';
  }

  /** Cambia los renglones de un borrador (CU-04). No toca el inventario (RN-02). */
  reemplazarDetalles(detalles: DetalleSolicitud[]): void {
    if (this.estado !== 'BORRADOR') {
      throw new SolicitudNoEditable(this.estado);
    }
    Solicitud.validarDetalles(detalles);
    this.detalles = [...detalles];
  }

  /**
   * Reglas de los renglones, para crear o editar:
   * cantidades enteras mayores que 0 (D-07) y un producto una sola vez (D-12).
   */
  static validarDetalles(detalles: DetalleSolicitud[]): void {
    const cantidadesInvalidas = detalles.filter(
      (d) => !Number.isInteger(d.cantidad) || d.cantidad <= 0,
    );
    if (cantidadesInvalidas.length > 0) {
      throw new DetallesInvalidos(
        'Las cantidades deben ser números enteros mayores que 0.',
        cantidadesInvalidas,
      );
    }

    const vistos = new Set<string>();
    const repetidos = new Set<string>();
    for (const { productoId } of detalles) {
      if (vistos.has(productoId)) repetidos.add(productoId);
      vistos.add(productoId);
    }
    if (repetidos.size > 0) {
      throw new DetallesInvalidos(
        'Un producto solo puede aparecer una vez en la solicitud.',
        { productosRepetidos: [...repetidos] },
      );
    }
  }

  /** 409 si desde el estado actual no se puede llegar al nuevo, incluido repetir la operación (D-16). */
  private validarTransicion(nuevo: EstadoSolicitud): void {
    if (!TRANSICIONES[this.estado].includes(nuevo)) {
      throw new TransicionInvalida(this.estado, nuevo);
    }
  }
}
