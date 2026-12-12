import type { TipoMovimiento } from "./tipos";

const FORMATO_FECHA = new Intl.DateTimeFormat("es", {
  dateStyle: "short",
  timeStyle: "short",
});

/** "2026-12-12T16:18:58Z" → "12/12/26, 12:18" (en la zona horaria del navegador). */
export function formatearFecha(iso: string): string {
  return FORMATO_FECHA.format(new Date(iso));
}

/** Nombre legible de cada tipo de movimiento. */
export const NOMBRE_MOVIMIENTO: Record<TipoMovimiento, string> = {
  ENTRADA: "Entrada",
  RESERVA: "Reserva",
  LIBERACION: "Liberación",
  SALIDA: "Salida",
};
