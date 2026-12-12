"use client";

import Link from "next/link";
import { EtiquetaMovimiento } from "@/components/etiqueta-movimiento";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { TarjetaIndicador } from "@/components/tarjeta-indicador";
import { api } from "@/lib/api";
import { formatearFecha } from "@/lib/formato";
import { useDatos } from "@/lib/use-datos";

/**
 * Pantalla "/" (CU-09): los cinco indicadores de RF-12.
 * Es componente de cliente: pide los datos desde el navegador al abrirse.
 */
export default function PaginaDashboard() {
  const { datos, error, cargando, recargar } = useDatos(api.obtenerDashboard);

  if (cargando) return <Cargando />;
  if (error || !datos) {
    return (
      <MensajeError mensaje={error ?? "Sin datos."} onReintentar={recargar} />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {/* 2 columnas en móvil y 4 desde lg (1024px o más de ancho). */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <TarjetaIndicador
          titulo="Productos"
          valor={datos.totalProductos}
          descripcion="Registrados en el inventario"
        />
        <TarjetaIndicador
          titulo="Pendientes de despacho"
          valor={datos.solicitudesPendientes}
          descripcion="Solicitudes confirmadas, con mercancía reservada"
        />
        <TarjetaIndicador
          titulo="Despachadas"
          valor={datos.solicitudesDespachadas}
          descripcion="Solicitudes que ya salieron del almacén"
        />
        <TarjetaIndicador
          titulo="Sin disponibilidad"
          valor={datos.productosSinDisponibilidad.length}
          descripcion="Productos con disponible 0"
          resaltar={datos.productosSinDisponibilidad.length > 0}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Seccion titulo="Productos sin disponibilidad">
          {datos.productosSinDisponibilidad.length === 0 ? (
            <Vacio texto="Todos los productos tienen disponible." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {datos.productosSinDisponibilidad.map((producto) => (
                <li key={producto.id} className="py-2">
                  <Link
                    href={`/productos/${producto.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    {producto.codigo}
                  </Link>
                  <p className="text-sm text-slate-600">{producto.nombre}</p>
                  <p className="text-xs text-slate-500">
                    Físico {producto.fisico} · Reservado {producto.reservado}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        {/* Ocupa 2 de las 3 columnas en pantallas grandes. */}
        <div className="lg:col-span-2">
          <Seccion titulo="Últimos movimientos">
            {datos.ultimosMovimientos.length === 0 ? (
              <Vacio texto="Todavía no hay movimientos." />
            ) : (
              // En pantallas angostas la tabla se desplaza de lado en vez de romperse.
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500">
                    <tr>
                      <th className="pb-2 pr-4 font-medium">Fecha</th>
                      <th className="pb-2 pr-4 font-medium">Tipo</th>
                      <th className="pb-2 pr-4 font-medium">Producto</th>
                      <th className="pb-2 pr-4 text-right font-medium">
                        Cantidad
                      </th>
                      <th className="pb-2 font-medium">Solicitud</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {datos.ultimosMovimientos.map((movimiento) => (
                      <tr key={movimiento.id}>
                        <td className="whitespace-nowrap py-2 pr-4 text-slate-600">
                          {formatearFecha(movimiento.fecha)}
                        </td>
                        <td className="py-2 pr-4">
                          <EtiquetaMovimiento tipo={movimiento.tipo} />
                        </td>
                        <td className="py-2 pr-4">
                          <span className="font-medium">
                            {movimiento.productoCodigo}
                          </span>{" "}
                          <span className="text-slate-500">
                            {movimiento.productoNombre}
                          </span>
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums">
                          {movimiento.cantidad}
                        </td>
                        <td className="py-2 text-slate-600">
                          {movimiento.solicitudCodigo ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Seccion>
        </div>
      </div>
    </div>
  );
}
