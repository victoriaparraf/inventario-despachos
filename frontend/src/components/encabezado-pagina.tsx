import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Cabecera de cada pantalla: título, descripción opcional, un enlace para
 * volver y acciones a la derecha (en móvil bajan debajo del título).
 * Así todas las pantallas comparten la misma estructura y jerarquía.
 */
export function EncabezadoPagina({
  titulo,
  descripcion,
  volver,
  extra,
  acciones,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  volver?: { href: string; texto: string };
  /** Algo junto al título, por ejemplo la etiqueta de estado. */
  extra?: ReactNode;
  acciones?: ReactNode;
}) {
  return (
    <div className="mb-6 space-y-3">
      {volver && (
        <Link
          href={volver.href}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          {volver.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
            {extra}
          </div>
          {descripcion && (
            <p className="text-sm text-muted-foreground">{descripcion}</p>
          )}
        </div>
        {acciones && (
          <div className="flex flex-wrap items-center gap-2">{acciones}</div>
        )}
      </div>
    </div>
  );
}
