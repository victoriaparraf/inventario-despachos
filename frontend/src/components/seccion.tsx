import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Tarjeta con título, para agrupar contenido dentro de una pantalla. */
export function Seccion({
  titulo,
  descripcion,
  accion,
  className,
  children,
}: {
  titulo: string;
  descripcion?: ReactNode;
  /** Un botón o enlace en la esquina superior derecha. */
  accion?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("shadow-xs", className)}>
      <CardHeader className="border-b">
        <CardTitle>
          <h2>{titulo}</h2>
        </CardTitle>
        {descripcion && <CardDescription>{descripcion}</CardDescription>}
        {accion && <CardAction>{accion}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
