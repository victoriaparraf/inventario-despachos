import { Badge } from "@/components/ui/badge";
import { NOMBRE_ESTADO } from "@/lib/formato";
import type { EstadoSolicitud } from "@/lib/tipos";
import { cn } from "@/lib/utils";

// Un color por estado, con su versión para el modo oscuro. El punto de color
// acompaña al texto: el estado nunca se distingue solo por el color.
const COLORES: Record<EstadoSolicitud, string> = {
  BORRADOR: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  CONFIRMADA:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  CANCELADA: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  DESPACHADA:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
};

export function EtiquetaEstado({ estado }: { estado: EstadoSolicitud }) {
  return (
    <Badge className={cn("gap-1.5", COLORES[estado])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {NOMBRE_ESTADO[estado]}
    </Badge>
  );
}
