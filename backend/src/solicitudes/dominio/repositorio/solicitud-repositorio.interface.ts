import { DetalleSolicitud, Solicitud } from '../entidades/solicitud';
import { EstadoSolicitud } from '../enums/estado-solicitud';

export const SOLICITUD_REPOSITORIO = 'ISolicitudRepositorio';

export interface NuevaSolicitud {
  solicitante: string;
  observaciones: string | null;
  detalles: DetalleSolicitud[];
}

/** Datos para listar solicitudes (RF-09). Es solo dato: no tiene reglas. */
export interface SolicitudResumen {
  id: string;
  codigo: string;
  estado: EstadoSolicitud;
  solicitante: string;
  observaciones: string | null;
  totalRenglones: number;
  creadoEn: Date;
  actualizadoEn: Date;
}

/** Detalle completo para mostrar una solicitud (CU-08, RF-10). */
export interface SolicitudConDetalle extends Omit<
  SolicitudResumen,
  'totalRenglones'
> {
  detalles: Array<{
    productoId: string;
    productoCodigo: string;
    productoNombre: string;
    cantidad: number;
  }>;
  historial: Array<{
    estadoAnterior: EstadoSolicitud | null;
    estadoNuevo: EstadoSolicitud;
    fecha: Date;
  }>;
}

export interface ISolicitudRepositorio {
  /** Inserta la solicitud en BORRADOR con sus renglones y le asigna un código (SOL-000001). Devuelve su id. */
  crear(solicitud: NuevaSolicitud): Promise<string>;

  /**
   * Lee la solicitud con sus renglones y BLOQUEA su fila (SELECT … FOR UPDATE)
   * hasta que termine la transacción (ADR-0003). Devuelve null si no existe.
   */
  obtenerParaActualizar(id: string): Promise<Solicitud | null>;

  /** Reemplaza los renglones guardados por los de la solicitud. */
  guardarDetalles(solicitud: Solicitud): Promise<void>;

  /** Guarda el estado de la solicitud y marca la fecha de actualización. */
  guardarEstado(solicitud: Solicitud): Promise<void>;

  /** Agrega una fila al historial de estados (RF-10). */
  registrarCambioDeEstado(
    solicitudId: string,
    estadoAnterior: EstadoSolicitud | null,
    estadoNuevo: EstadoSolicitud,
  ): Promise<void>;

  /** De la más reciente a la más antigua; filtra por estado si se indica (RF-09). */
  listar(estado?: EstadoSolicitud): Promise<SolicitudResumen[]>;

  obtenerConDetalle(id: string): Promise<SolicitudConDetalle | null>;
}
