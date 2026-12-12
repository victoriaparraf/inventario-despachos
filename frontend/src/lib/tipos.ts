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

// --- Productos (GET /productos, GET /productos/:id) ---

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  /** Unidades que hay en el almacén. */
  fisico: number;
  /** Unidades comprometidas por solicitudes confirmadas. */
  reservado: number;
  /** fisico - reservado: lo que todavía se puede reservar. */
  disponible: number;
}

/** Un movimiento del historial de un producto (GET /productos/:id/movimientos). */
export interface Movimiento {
  id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fecha: string;
  /** Solicitud que lo originó (RESERVA, LIBERACION, SALIDA). */
  solicitudId: string | null;
  solicitudCodigo: string | null;
  /** Clave con la que se registró una ENTRADA. */
  claveIdempotencia: string | null;
  nota: string | null;
}

/** Respuesta de POST /productos/:id/entradas. */
export interface EntradaRegistrada {
  movimiento: Movimiento;
  producto: Producto;
  /** false si la misma clave ya se había usado: la API devolvió la entrada original. */
  esNueva: boolean;
}

// --- Solicitudes ---

/** Un renglón al enviarlo a la API: qué producto y cuántas unidades. */
export interface RenglonNuevo {
  productoId: string;
  cantidad: number;
}

/** Una solicitud en el listado (GET /solicitudes). */
export interface SolicitudResumen {
  id: string;
  /** Código legible, por ejemplo SOL-000001. */
  codigo: string;
  estado: EstadoSolicitud;
  solicitante: string;
  observaciones: string | null;
  totalRenglones: number;
  creadoEn: string;
  actualizadoEn: string;
}

/** Un renglón al leerlo de la API, con el producto ya resuelto. */
export interface Renglon {
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  cantidad: number;
}

/** Un cambio de estado; estadoAnterior es null en la creación. */
export interface CambioDeEstado {
  estadoAnterior: EstadoSolicitud | null;
  estadoNuevo: EstadoSolicitud;
  fecha: string;
}

/** Una solicitud completa (GET /solicitudes/:id y respuesta de toda acción). */
export interface SolicitudDetalle extends Omit<
  SolicitudResumen,
  "totalRenglones"
> {
  detalles: Renglon[];
  historial: CambioDeEstado[];
}

/** Lo que viene en `detalles` de un error INVENTARIO_INSUFICIENTE (409). */
export interface FaltanteDeInventario {
  productoId: string;
  solicitado: number;
  disponible: number;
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
