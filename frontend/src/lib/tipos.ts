/**
 * Forma de los datos que devuelve la API. Son copias de los DTO de respuesta del
 * backend (ver Swagger en /api/docs). Si el backend cambia una respuesta, se cambia aquí.
 */

export type TipoMovimiento = "ENTRADA" | "RESERVA" | "LIBERACION" | "SALIDA";

export type EstadoSolicitud =
  "BORRADOR" | "CONFIRMADA" | "CANCELADA" | "DESPACHADA";

/** Forma de todos los errores de la API. */
export interface RespuestaError {
  statusCode: number;
  codigo: string;
  mensaje: string;
  detalles?: unknown;
}

// --- Dashboard (GET /dashboard) ---

export interface ProductoSinDisponibilidad {
  id: string;
  codigo: string;
  nombre: string;
  fisico: number;
  reservado: number;
}

export interface MovimientoReciente {
  id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  solicitudId: string | null;
  solicitudCodigo: string | null;
  /** Fecha en formato ISO, por ejemplo "2026-12-12T16:18:58.706Z". */
  fecha: string;
}

export interface Dashboard {
  totalProductos: number;
  solicitudesPendientes: number;
  solicitudesDespachadas: number;
  productosSinDisponibilidad: ProductoSinDisponibilidad[];
  ultimosMovimientos: MovimientoReciente[];
}
