import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  LockIcon,
  LockOpenIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { NOMBRE_MOVIMIENTO } from "@/lib/formato";
import type { TipoMovimiento } from "@/lib/tipos";
import { cn } from "@/lib/utils";

// Un color y un ícono por tipo para distinguirlos de un vistazo.
const ESTILO: Record<
  TipoMovimiento,
  { clases: string; icono: typeof LockIcon }
> = {
  ENTRADA: {
    clases:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    icono: ArrowDownToLineIcon,
  },
  RESERVA: {
    clases: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    icono: LockIcon,
  },
  LIBERACION: {
    clases: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
    icono: LockOpenIcon,
  },
  SALIDA: {
    clases:
      "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
    icono: ArrowUpFromLineIcon,
  },
};

export function EtiquetaMovimiento({ tipo }: { tipo: TipoMovimiento }) {
  const { clases, icono: Icono } = ESTILO[tipo];
  return (
    <Badge className={cn(clases)}>
      <Icono aria-hidden="true" data-icon="inline-start" />
      {NOMBRE_MOVIMIENTO[tipo]}
    </Badge>
  );
}
