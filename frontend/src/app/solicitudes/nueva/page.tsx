"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  aRenglonesNuevos,
  EditorRenglones,
  type RenglonEnEdicion,
  renglonesValidos,
} from "@/components/editor-renglones";
import { Cargando, MensajeError } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { api, ErrorDeApi } from "@/lib/api";
import { useDatos } from "@/lib/use-datos";
import { validarLargo } from "@/lib/validaciones";

/**
 * Pantalla "/solicitudes/nueva" (CU-04): arma un borrador.
 * Crear un borrador NO toca el inventario (RN-02): reservar es al confirmar.
 */
export default function PaginaNuevaSolicitud() {
  const router = useRouter();
  // La lista de productos para elegir en cada renglón.
  const productos = useDatos(api.buscarProductos);

  const [solicitante, setSolicitante] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [renglones, setRenglones] = useState<RenglonEnEdicion[]>([
    { productoId: "", cantidad: "" },
  ]);
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorSolicitante = intentado
    ? solicitante.trim() === ""
      ? "Indica quién pide la mercancía."
      : validarLargo(solicitante, 120)
    : null;
  const errorObservaciones = validarLargo(observaciones, 2000);

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setIntentado(true);
    if (
      solicitante.trim() === "" ||
      validarLargo(solicitante, 120) ||
      errorObservaciones ||
      !renglonesValidos(renglones)
    ) {
      return; // los errores ya se ven bajo cada campo
    }

    setEnviando(true);
    setError(null);
    try {
      const creada = await api.crearSolicitud({
        solicitante: solicitante.trim(),
        observaciones: observaciones.trim() || undefined,
        detalles: aRenglonesNuevos(renglones),
      });
      // Navega al detalle de la solicitud recién creada, donde se puede confirmar.
      router.push(`/solicitudes/${creada.id}`);
    } catch (e) {
      setError(e instanceof ErrorDeApi ? e.message : "Error inesperado.");
      setEnviando(false);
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
    <form onSubmit={guardar} className="space-y-6" noValidate>
      <div>
        <Link
          href="/solicitudes"
          className="text-sm text-slate-600 hover:text-slate-900 hover:underline"
        >
          ← Volver a solicitudes
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Nueva solicitud</h1>
        <p className="mt-1 text-sm text-slate-600">
          Se guarda como borrador: todavía no reserva mercancía.
        </p>
      </div>

      <Seccion titulo="Datos">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="solicitante" className="block text-sm font-medium">
              Solicitante
            </label>
            <input
              id="solicitante"
              value={solicitante}
              onChange={(e) => setSolicitante(e.target.value)}
              placeholder="Tienda, cliente o área que pide"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
            {errorSolicitante && (
              <p className="mt-1 text-xs text-red-700">{errorSolicitante}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="observaciones"
              className="block text-sm font-medium"
            >
              Observaciones{" "}
              <span className="font-normal text-slate-500">(opcional)</span>
            </label>
            <input
              id="observaciones"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Destino, horario de entrega…"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
            {errorObservaciones && (
              <p className="mt-1 text-xs text-red-700">{errorObservaciones}</p>
            )}
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Productos">
        <EditorRenglones
          productos={productos.datos}
          renglones={renglones}
          onChange={setRenglones}
          mostrarErrores={intentado}
        />
      </Seccion>

      {error && (
        <p
          className="rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 sm:w-auto"
      >
        {enviando ? "Guardando…" : "Guardar borrador"}
      </button>
    </form>
  );
}
