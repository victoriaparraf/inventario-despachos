"use client";

import { useState } from "react";
import {
  aRenglonesNuevos,
  EditorRenglones,
  nuevoRenglon,
  type RenglonEnEdicion,
  renglonesValidos,
} from "@/components/editor-renglones";
import { Cargando, MensajeError } from "@/components/estados";
import { Button } from "@/components/ui/button";
import { api, ErrorDeApi } from "@/lib/api";
import { obtenerCatalogo } from "@/lib/catalogo-productos";
import type { SolicitudDetalle } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";

/**
 * Edición de los renglones de un borrador, dentro del detalle de la solicitud.
 * La lista de productos sale del catálogo compartido: si ya se pidió hace poco
 * (por ejemplo, al crear la solicitud), no se vuelve a pedir.
 */
export function EditarRenglones({
  solicitud,
  onTerminar,
}: {
  solicitud: SolicitudDetalle;
  /** guardado = true si se guardaron cambios (la pantalla vuelve a pedir la solicitud). */
  onTerminar: (guardado: boolean) => void;
}) {
  const productos = useDatos(obtenerCatalogo);
  // Se parte de los renglones actuales, con la cantidad como texto.
  const [renglones, setRenglones] = useState<RenglonEnEdicion[]>(() =>
    solicitud.detalles.map((d) =>
      nuevoRenglon({ productoId: d.productoId, cantidad: String(d.cantidad) }),
    ),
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
        <MensajeError titulo="No se guardaron los cambios" mensaje={error} />
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={guardar} disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onTerminar(false)}
          disabled={guardando}
        >
          Descartar
        </Button>
      </div>
    </div>
  );
}
