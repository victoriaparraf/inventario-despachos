import { ProductoConExistencia } from '../../../dominio/repositorio/producto-repositorio.interface';

/** Un producto con sus tres cantidades (RF-02). */
export class ProductoRespuesta {
  id: string;
  /** @example ARR-001 */
  codigo: string;
  /** @example Arroz blanco 1 kg */
  nombre: string;
  descripcion: string | null;
  /** Unidades que hay en el almacén. */
  fisico: number;
  /** Unidades comprometidas por solicitudes confirmadas. */
  reservado: number;
  /** fisico - reservado: lo que todavía se puede reservar. */
  disponible: number;

  static desde(producto: ProductoConExistencia): ProductoRespuesta {
    return {
      id: producto.id,
      codigo: producto.codigo,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      fisico: producto.fisico,
      reservado: producto.reservado,
      disponible: producto.fisico - producto.reservado,
    };
  }
}
