"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { api } from "@/lib/api";
import { useDatos } from "@/lib/use-datos";

/** Pantalla "/productos" (CU-01): listado con búsqueda por código o nombre. */
export default function PaginaProductos() {
  // Dos estados distintos: lo que se está escribiendo y lo que se buscó.
  // Así no se llama a la API con cada tecla, sino al pulsar Buscar o Enter.
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");

  // useCallback: la función solo cambia cuando cambia `busqueda`.
  // Cuando cambia, useDatos vuelve a pedir los productos.
  const cargar = useCallback(() => api.buscarProductos(busqueda), [busqueda]);
  const { datos, error, cargando, recargar } = useDatos(cargar);

  function buscar(evento: React.FormEvent) {
    evento.preventDefault(); // sin esto, el navegador recargaría la página al enviar
    setBusqueda(texto);
  }

  function limpiar() {
    setTexto("");
    setBusqueda("");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Productos</h1>

      <form onSubmit={buscar} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar por código o nombre…"
          aria-label="Buscar productos"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none sm:max-w-sm"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Buscar
          </button>
          {busqueda && (
            <button
              type="button"
              onClick={limpiar}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Limpiar
            </button>
          )}
        </div>
      </form>

      {cargando ? (
        <Cargando />
      ) : error ? (
        <MensajeError mensaje={error} onReintentar={recargar} />
      ) : !datos || datos.length === 0 ? (
        <Vacio
          texto={
            busqueda
              ? `Ningún producto coincide con «${busqueda}».`
              : "No hay productos registrados."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 text-right font-medium">Físico</th>
                <th className="px-4 py-3 text-right font-medium">Reservado</th>
                <th className="px-4 py-3 text-right font-medium">Disponible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos.map((producto) => (
                <tr key={producto.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    <Link
                      href={`/productos/${producto.id}`}
                      className="hover:underline"
                    >
                      {producto.codigo}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{producto.nombre}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {producto.fisico}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {producto.reservado}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold tabular-nums ${
                      producto.disponible === 0 ? "text-amber-600" : ""
                    }`}
                  >
                    {producto.disponible}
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
