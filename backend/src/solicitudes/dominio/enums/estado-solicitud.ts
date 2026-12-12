/**
 * Estados de una solicitud de despacho (DD-02).
 * Las transiciones permitidas se programan en el dominio de solicitudes.
 */
export const ESTADOS_SOLICITUD = [
  'BORRADOR',
  'CONFIRMADA',
  'CANCELADA',
  'DESPACHADA',
] as const;

export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD)[number];
