"use client";

import type { Producto } from "@/lib/tipos";
import { validarCantidad } from "@/lib/validaciones";

/**
 * Un renglón MIENTRAS se edita: la cantidad es texto (lo que hay escrito en el
 * campo, que puede estar vacío o mal) y el producto puede no estar elegido aún.
 */
export interface RenglonEnEdicion {
  productoId: string;
  cantidad: string;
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
  function cambiar(indice: number, cambios: Partial<RenglonEnEdicion>) {
    onChange(
      renglones.map((r, i) => (i === indice ? { ...r, ...cambios } : r)),
    );
  }

  function quitar(indice: number) {
    onChange(renglones.filter((_, i) => i !== indice));
  }

  function agregar() {
    onChange([...renglones, { productoId: "", cantidad: "" }]);
  }

  const elegidos = new Set(renglones.map((r) => r.productoId));

  return (
    <div className="space-y-3">
      {renglones.length === 0 && (
        <p className="text-sm text-slate-500">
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

        return (
          <div
            // El índice sirve de key porque las filas no se reordenan.
            key={indice}
            className="rounded-md border border-slate-200 p-3"
          >
            {/* En móvil, uno debajo del otro; desde sm, en una fila. */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex-1">
                <label className="sr-only" htmlFor={`producto-${indice}`}>
                  Producto
                </label>
                <select
                  id={`producto-${indice}`}
                  value={renglon.productoId}
                  onChange={(e) =>
                    cambiar(indice, { productoId: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                >
                  <option value="">Elige un producto…</option>
                  {productos.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      // Un producto solo puede ir en un renglón (D-12).
                      disabled={
                        elegidos.has(p.id) && p.id !== renglon.productoId
                      }
                    >
                      {p.codigo} · {p.nombre} (disponible {p.disponible})
                    </option>
                  ))}
                </select>
                {errorProducto && (
                  <p className="mt-1 text-xs text-red-700">{errorProducto}</p>
                )}
              </div>

              <div className="sm:w-32">
                <label className="sr-only" htmlFor={`cantidad-${indice}`}>
                  Cantidad
                </label>
                <input
                  id={`cantidad-${indice}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="Cantidad"
                  value={renglon.cantidad}
                  onChange={(e) =>
                    cambiar(indice, { cantidad: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => quitar(indice)}
                className="rounded-md px-3 py-2 text-sm text-red-700 hover:bg-red-50"
              >
                Quitar
              </button>
            </div>

            {errorCantidad && (
              <p className="mt-1 text-xs text-red-700">{errorCantidad}</p>
            )}
            {!errorCantidad && superaDisponible && (
              <p className="mt-1 text-xs text-amber-700">
                Supera el disponible actual ({producto.disponible}): al
                confirmar no alcanzaría.
              </p>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={agregar}
        disabled={renglones.length >= productos.length}
        className="rounded-md border border-dashed border-slate-400 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
      >
        + Agregar producto
      </button>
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
