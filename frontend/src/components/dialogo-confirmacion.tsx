"use client";

import { TriangleAlertIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Pide confirmación antes de una acción que no se puede deshacer.
 *
 * Reemplaza a window.confirm: ese cuadro bloquea la página, no se puede estilar y
 * cada navegador lo muestra distinto. AlertDialog (Radix) es un modal propio y
 * accesible: lleva el foco al diálogo, no deja tabular fuera de él, se cierra con
 * Esc, devuelve el foco al botón que lo abrió y los lectores de pantalla lo
 * anuncian como alerta (role="alertdialog").
 *
 * Es controlado: el padre decide si está abierto (`abierto`) y recibe el cierre.
 */
export function DialogoConfirmacion({
  abierto,
  onCambiarAbierto,
  titulo,
  descripcion,
  textoConfirmar,
  peligroso = false,
  onConfirmar,
}: {
  abierto: boolean;
  onCambiarAbierto: (abierto: boolean) => void;
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  /** Pinta el botón de confirmar en rojo (por ejemplo, para cancelar una solicitud). */
  peligroso?: boolean;
  onConfirmar: () => void;
}) {
  return (
    <AlertDialog open={abierto} onOpenChange={onCambiarAbierto}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia
            className={
              peligroso
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }
          >
            <TriangleAlertIcon aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* El foco empieza en "Volver": la opción segura es la más fácil. */}
          <AlertDialogCancel>Volver</AlertDialogCancel>
          <AlertDialogAction
            variant={peligroso ? "destructive" : "default"}
            onClick={onConfirmar}
          >
            {textoConfirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
