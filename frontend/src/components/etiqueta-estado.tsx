import { NOMBRE_ESTADO } from "@/lib/formato";
import type { EstadoSolicitud } from "@/lib/tipos";

const COLORES: Record<EstadoSolicitud, string> = {
  BORRADOR: "bg-slate-100 text-slate-700",
  CONFIRMADA: "bg-amber-100 text-amber-800",
  CANCELADA: "bg-red-100 text-red-800",
  DESPACHADA: "bg-emerald-100 text-emerald-800",
};

export function EtiquetaEstado({ estado }: { estado: EstadoSolicitud }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${COLORES[estado]}`}
    >
      {NOMBRE_ESTADO[estado]}
    </span>
  );
}
