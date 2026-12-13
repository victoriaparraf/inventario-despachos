import { AlertCircleIcon, InboxIcon, LoaderCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/components/ui/empty";

/**
 * Los tres estados que toda pantalla muestra mientras pide datos:
 * cargando, error y vacío. Se reutilizan en todas las pantallas (DRY).
 */

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <p
      className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
      role="status"
    >
      <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
      {texto}
    </p>
  );
}

export function MensajeError({
  titulo = "No se pudo completar",
  mensaje,
  onReintentar,
}: {
  titulo?: string;
  mensaje: string;
  onReintentar?: () => void;
}) {
  return (
    <Alert variant="destructive" className="border-destructive/30">
      <AlertCircleIcon aria-hidden="true" />
      <AlertTitle>{titulo}</AlertTitle>
      <AlertDescription>
        <p>{mensaje}</p>
        {onReintentar && (
          <Button
            variant="outline"
            size="sm"
            onClick={onReintentar}
            className="mt-2"
          >
            Reintentar
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return (
    <Empty className="py-8">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <InboxIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyDescription>{texto}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
