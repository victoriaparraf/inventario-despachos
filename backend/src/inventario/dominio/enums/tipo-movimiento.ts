/**
 * Tipos de movimiento de inventario (DD-03). Cada uno explica un cambio de existencias:
 * - ENTRADA:    llega mercancía; sube el físico.
 * - RESERVA:    se confirma una solicitud; sube el reservado.
 * - LIBERACION: se cancela una solicitud confirmada; baja el reservado.
 * - SALIDA:     se despacha una solicitud; bajan físico y reservado.
 */
export const TIPOS_MOVIMIENTO = [
  'ENTRADA',
  'RESERVA',
  'LIBERACION',
  'SALIDA',
] as const;

export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number];
