export const PRODUCTO_REPOSITORIO = 'IProductoRepositorio';

/** Un producto con sus cantidades. Es solo dato para consultar: no tiene reglas. */
export interface ProductoConExistencia {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  fisico: number;
  reservado: number;
}

export interface IProductoRepositorio {
  /** Busca por parte del código o del nombre, sin distinguir mayúsculas (RF-01). Sin texto, devuelve todos. */
  buscar(texto?: string): Promise<ProductoConExistencia[]>;

  obtener(id: string): Promise<ProductoConExistencia | null>;

  existe(id: string): Promise<boolean>;

  /** De la lista recibida, devuelve los ids que sí existen. */
  idsExistentes(ids: string[]): Promise<string[]>;
}
