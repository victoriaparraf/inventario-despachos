import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Fondo y color del ícono según el tono. Se repite en claro y oscuro.
const TONOS = {
  marca: "bg-primary/10 text-primary",
  ambar: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  verde:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  rojo: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  gris: "bg-muted text-muted-foreground",
};

/** Un número grande con su título e ícono, para los indicadores. */
export function TarjetaIndicador({
  titulo,
  valor,
  descripcion,
  icono: Icono,
  tono = "marca",
  resaltar = false,
}: {
  titulo: string;
  valor: number;
  descripcion: string;
  icono: LucideIcon;
  tono?: keyof typeof TONOS;
  /** Pinta el número en rojo para llamar la atención (por ejemplo, un disponible en 0). */
  resaltar?: boolean;
}) {
  return (
    <Card className="gap-3 px-(--card-spacing) shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{titulo}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            TONOS[tono],
          )}
        >
          <Icono className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p
        className={cn(
          "text-3xl font-semibold tracking-tight tabular-nums",
          resaltar && "text-red-600 dark:text-red-400",
        )}
      >
        {valor}
      </p>
      <p className="text-xs text-muted-foreground">{descripcion}</p>
    </Card>
  );
}
