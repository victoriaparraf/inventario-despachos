"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { SelectorProducto } from "@/components/selector-producto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Producto } from "@/lib/tipos";
import { validarCantidad } from "@/lib/validaciones";

/**
 * Un renglón MIENTRAS se edita: la cantidad es texto (lo que hay escrito en el
 * campo, que puede estar vacío o mal) y el producto puede no estar elegido aún.
 *
 * `clave` identifica la fila mientras existe y es la `key` de React. Antes se
 * usaba el índice: al quitar una fila del medio, las de abajo cambiaban de
 * índice y React podía reutilizar el estado interno de los campos de otra fila.
 * Con una clave propia, cada fila conserva lo suyo.
 */
export interface RenglonEnEdicion {
  clave: string;
  productoId: string;
  cantidad: string;
}

let contador = 0;
/** Clave única para una fila nueva (solo vive en el navegador, no va a la API). */
export function nuevoRenglon(
  datos: Partial<Omit<RenglonEnEdicion, "clave">> = {},
): RenglonEnEdicion {
  contador += 1;
  return {
    clave: `renglon-${contador}`,
    productoId: "",
    cantidad: "",
    ...datos,
  };
}

/**
 * Editor de renglones de un borrador: un producto y una cantidad por fila.
 *
 * Es un componente CONTROLADO: no guarda los renglones él mismo. Los recibe del
 * padre (`renglones`) y le avisa de cada cambio (`onChange`). Así el mismo editor
 * sirve para crear una solicitud y para editar un borrador.
 */
export function EditorRenglones({
  productos,
  renglones,
  onChange,
  mostrarErrores,
}: {
  productos: Producto[];
  renglones: RenglonEnEdicion[];
  onChange: (renglones: RenglonEnEdicion[]) => void;
  /** Muestra los errores de cada fila (después del primer intento de guardar). */
  mostrarErrores: boolean;
}) {
  // Nunca se modifica el arreglo recibido: se arma uno nuevo y se entrega al padre.
  function cambiar(clave: string, cambios: Partial<RenglonEnEdicion>) {
    onChange(
      renglones.map((r) => (r.clave === clave ? { ...r, ...cambios } : r)),
    );
  }

  function quitar(clave: string) {
    onChange(renglones.filter((r) => r.clave !== clave));
  }

  function agregar() {
    onChange([...renglones, nuevoRenglon()]);
  }

  const elegidos = new Set(renglones.map((r) => r.productoId));

  return (
    <div className="space-y-3">
      {renglones.length === 0 && (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Sin productos todavía. Puedes guardar el borrador vacío y completarlo
          después, pero para confirmarlo hace falta al menos uno.
        </p>
      )}

      {renglones.map((renglon, indice) => {
        const producto = productos.find((p) => p.id === renglon.productoId);
        const errorProducto =
          mostrarErrores && !renglon.productoId ? "Elige un producto." : null;
        const errorCantidad =
          mostrarErrores || renglon.cantidad !== ""
            ? validarCantidad(renglon.cantidad)
            : null;
        // Un borrador no reserva nada, así que no se bloquea: solo se avisa.
        const superaDisponible =
          producto && Number(renglon.cantidad) > producto.disponible;
        const idProducto = `${renglon.clave}-producto`;
        const idCantidad = `${renglon.clave}-cantidad`;
        const idMensajes = `${renglon.clave}-mensajes`;

        return (
          <div
            key={renglon.clave}
            className="rounded-lg border bg-muted/30 p-3"
            role="group"
            aria-label={`Producto ${indice + 1}`}
          >
            {/* En móvil, uno debajo del otro; desde sm, en una fila. */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor={idProducto} className="text-xs">
                  Producto
                </Label>
                <SelectorProducto
                  id={idProducto}
                  productos={productos}
                  valor={renglon.productoId}
                  onCambiar={(productoId) =>
                    cambiar(renglon.clave, { productoId })
                  }
                  ocupados={elegidos}
                  invalido={!!errorProducto}
                  descripcionId={idMensajes}
                />
              </div>

              <div className="space-y-1.5 sm:w-32">
                <Label htmlFor={idCantidad} className="text-xs">
                  Cantidad
                </Label>
                <Input
                  id={idCantidad}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={renglon.cantidad}
                  onChange={(e) =>
                    cambiar(renglon.clave, { cantidad: e.target.value })
                  }
                  aria-invalid={!!errorCantidad || undefined}
                  aria-describedby={idMensajes}
                  className="bg-background"
                />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => quitar(renglon.clave)}
                aria-label={`Quitar el producto ${indice + 1}`}
                className="self-end text-muted-foreground hover:text-destructive"
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </div>

            <div id={idMensajes} aria-live="polite">
              {errorProducto && (
                <p className="mt-2 text-xs text-destructive">{errorProducto}</p>
              )}
              {errorCantidad && (
                <p className="mt-2 text-xs text-destructive">{errorCantidad}</p>
              )}
              {!errorCantidad && superaDisponible && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                  Supera el disponible actual ({producto.disponible}): al
                  confirmar no alcanzaría.
                </p>
              )}
            </div>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        onClick={agregar}
        disabled={renglones.length >= productos.length}
        className="w-full border-dashed"
      >
        <PlusIcon aria-hidden="true" data-icon="inline-start" />
        Agregar producto
      </Button>
    </div>
  );
}

/** true si todos los renglones tienen producto y una cantidad válida. */
export function renglonesValidos(renglones: RenglonEnEdicion[]): boolean {
  return renglones.every(
    (r) => r.productoId !== "" && validarCantidad(r.cantidad) === null,
  );
}

/** Convierte lo escrito en el formato que espera la API. */
export function aRenglonesNuevos(renglones: RenglonEnEdicion[]) {
  return renglones.map((r) => ({
    productoId: r.productoId,
    cantidad: Number(r.cantidad),
  }));
}
