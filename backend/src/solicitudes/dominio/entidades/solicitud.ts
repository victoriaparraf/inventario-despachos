import { EstadoSolicitud } from '../enums/estado-solicitud';
import { DetallesInvalidos } from '../errores/detalles-invalidos';
import { SolicitudNoEditable } from '../errores/solicitud-no-editable';

/** Un renglón: qué producto y cuántas unidades. */
export interface DetalleSolicitud {
  productoId: string;
  cantidad: number;
}

/**
 * Una solicitud de despacho y lo que se puede hacer con ella (DD-02).
 * Aquí viven las reglas de la solicitud: qué renglones son válidos, cuándo se puede
 * editar y, en el siguiente paso, qué transiciones de estado se permiten.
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
}
