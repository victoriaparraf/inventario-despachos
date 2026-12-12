"use client";

import { useState } from "react";
import {
  aRenglonesNuevos,
  EditorRenglones,
  type RenglonEnEdicion,
  renglonesValidos,
} from "@/components/editor-renglones";
import { Cargando, MensajeError } from "@/components/estados";
import { api, ErrorDeApi } from "@/lib/api";
import type { SolicitudDetalle } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";

/**
 * Edición de los renglones de un borrador, dentro del detalle de la solicitud.
 * Es un componente aparte para pedir la lista de productos solo cuando se edita.
 */
export function EditarRenglones({
  solicitud,
  onTerminar,
}: {
  solicitud: SolicitudDetalle;
  /** guardado = true si se guardaron cambios (la pantalla vuelve a pedir la solicitud). */
  onTerminar: (guardado: boolean) => void;
}) {
  const productos = useDatos(api.buscarProductos);
  // Se parte de los renglones actuales, con la cantidad como texto.
  const [renglones, setRenglones] = useState<RenglonEnEdicion[]>(() =>
    solicitud.detalles.map((d) => ({
      productoId: d.productoId,
      cantidad: String(d.cantidad),
    })),
  );
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar() {
    setIntentado(true);
    if (!renglonesValidos(renglones)) return;

    setGuardando(true);
    setError(null);
    try {
      await api.actualizarRenglones(solicitud.id, aRenglonesNuevos(renglones));
      onTerminar(true);
    } catch (e) {
      // Por ejemplo 409 si otra persona la confirmó mientras se editaba.
      setError(e instanceof ErrorDeApi ? e.message : "Error inesperado.");
      setGuardando(false);
    }
  }

  if (productos.cargando) return <Cargando />;
  if (productos.error || !productos.datos) {
    return (
      <MensajeError
        mensaje={productos.error ?? "Sin datos."}
        onReintentar={productos.recargar}
      />
    );
  }

  return (
    <div className="space-y-4">
      <EditorRenglones
        productos={productos.datos}
        renglones={renglones}
        onChange={setRenglones}
        mostrarErrores={intentado}
      />
      {error && (
        <p
          className="rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {guardando ? "Guardando…" : "Guardar cambios"}
        </button>
        <button
          type="button"
          onClick={() => onTerminar(false)}
          disabled={guardando}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
