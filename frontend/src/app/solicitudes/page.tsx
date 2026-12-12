"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { EtiquetaEstado } from "@/components/etiqueta-estado";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { api } from "@/lib/api";
import { formatearFecha, NOMBRE_ESTADO } from "@/lib/formato";
import type { EstadoSolicitud } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";

const FILTROS: Array<EstadoSolicitud | undefined> = [
  undefined, // "Todas"
  "BORRADOR",
  "CONFIRMADA",
  "DESPACHADA",
  "CANCELADA",
];

/** Pantalla "/solicitudes" (CU-08): listado con filtro por estado. */
export default function PaginaSolicitudes() {
  const [estado, setEstado] = useState<EstadoSolicitud | undefined>();

  const cargar = useCallback(() => api.listarSolicitudes(estado), [estado]);
  const { datos, error, cargando, recargar } = useDatos(cargar);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Solicitudes</h1>
        <Link
          href="/solicitudes/nueva"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Nueva solicitud
        </Link>
      </div>

      {/* Filtro: un botón por estado. El activo se pinta oscuro. */}
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrar por estado"
      >
        {FILTROS.map((filtro) => (
          <button
            key={filtro ?? "TODAS"}
            type="button"
            onClick={() => setEstado(filtro)}
            aria-pressed={estado === filtro}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              estado === filtro
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {filtro ? NOMBRE_ESTADO[filtro] : "Todas"}
          </button>
        ))}
      </div>

      {cargando ? (
        <Cargando />
      ) : error ? (
        <MensajeError mensaje={error} onReintentar={recargar} />
      ) : !datos || datos.length === 0 ? (
        <Vacio
          texto={
            estado
              ? `No hay solicitudes en estado ${NOMBRE_ESTADO[estado].toLowerCase()}.`
              : "Todavía no hay solicitudes."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Solicitante</th>
                <th className="px-4 py-3 text-right font-medium">Productos</th>
                <th className="px-4 py-3 font-medium">Actualizada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos.map((solicitud) => (
                <tr key={solicitud.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    <Link
                      href={`/solicitudes/${solicitud.id}`}
                      className="hover:underline"
                    >
                      {solicitud.codigo}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <EtiquetaEstado estado={solicitud.estado} />
                  </td>
                  <td className="px-4 py-3">{solicitud.solicitante}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {solicitud.totalRenglones}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatearFecha(solicitud.actualizadoEn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
