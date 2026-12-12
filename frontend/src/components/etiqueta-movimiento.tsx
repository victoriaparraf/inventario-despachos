import { NOMBRE_MOVIMIENTO } from "@/lib/formato";
import type { TipoMovimiento } from "@/lib/tipos";

// Un color por tipo para distinguirlos de un vistazo.
const COLORES: Record<TipoMovimiento, string> = {
  ENTRADA: "bg-emerald-100 text-emerald-800",
  RESERVA: "bg-amber-100 text-amber-800",
  LIBERACION: "bg-sky-100 text-sky-800",
  SALIDA: "bg-violet-100 text-violet-800",
};

export function EtiquetaMovimiento({ tipo }: { tipo: TipoMovimiento }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${COLORES[tipo]}`}
    >
      {NOMBRE_MOVIMIENTO[tipo]}
    </span>
  );
}
