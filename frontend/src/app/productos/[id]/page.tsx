"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { Cargando, MensajeError } from "@/components/estados";
import { FormularioEntrada } from "@/components/formulario-entrada";
import { Seccion } from "@/components/seccion";
import { TablaMovimientos } from "@/components/tabla-movimientos";
import { TarjetaIndicador } from "@/components/tarjeta-indicador";
import { api } from "@/lib/api";
import { useDatos } from "@/lib/use-datos";

/**
 * Pantalla "/productos/[id]" (CU-02, CU-03).
 * La carpeta se llama [id] con corchetes: es una ruta dinámica. Para
 * /productos/abc-123, useParams() devuelve { id: "abc-123" }.
 */
export default function PaginaProducto() {
  const { id } = useParams<{ id: string }>();

  // Dos pedidos independientes: el producto y su historial.
  const cargarProducto = useCallback(() => api.obtenerProducto(id), [id]);
  const cargarMovimientos = useCallback(() => api.listarMovimientos(id), [id]);
  const producto = useDatos(cargarProducto);
  const movimientos = useDatos(cargarMovimientos);

  // Tras registrar una entrada, se vuelven a pedir los dos para ver el cambio.
  const { recargar: recargarProducto } = producto;
  const { recargar: recargarMovimientos } = movimientos;
  const alRegistrarEntrada = useCallback(() => {
    recargarProducto();
    recargarMovimientos();
  }, [recargarProducto, recargarMovimientos]);

  if (producto.cargando && !producto.datos) return <Cargando />;
  if (producto.error || !producto.datos) {
    return (
      <div className="space-y-4">
        <VolverAProductos />
        <MensajeError
          mensaje={producto.error ?? "Sin datos."}
          onReintentar={producto.recargar}
        />
      </div>
    );
  }

  const p = producto.datos;
  return (
    <div className="space-y-6">
      <div>
        <VolverAProductos />
        <h1 className="mt-2 text-2xl font-semibold">
          {p.codigo} · {p.nombre}
        </h1>
        {p.descripcion && (
          <p className="mt-1 text-sm text-slate-600">{p.descripcion}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <TarjetaIndicador
          titulo="Físico"
          valor={p.fisico}
          descripcion="En el almacén"
        />
        <TarjetaIndicador
          titulo="Reservado"
          valor={p.reservado}
          descripcion="Comprometido por solicitudes"
        />
        <TarjetaIndicador
          titulo="Disponible"
          valor={p.disponible}
          descripcion="Físico − reservado"
          resaltar={p.disponible === 0}
        />
      </div>

      {/* En pantallas grandes: formulario a la izquierda (1/3) e historial a la derecha (2/3). */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Seccion titulo="Registrar entrada">
          <FormularioEntrada
            productoId={p.id}
            onRegistrada={alRegistrarEntrada}
          />
        </Seccion>
        <div className="lg:col-span-2">
          <Seccion titulo="Historial de movimientos">
            {movimientos.cargando && !movimientos.datos ? (
              <Cargando />
            ) : movimientos.error || !movimientos.datos ? (
              <MensajeError
                mensaje={movimientos.error ?? "Sin datos."}
                onReintentar={movimientos.recargar}
              />
            ) : (
              <TablaMovimientos movimientos={movimientos.datos} />
            )}
          </Seccion>
        </div>
      </div>
    </div>
  );
}

function VolverAProductos() {
  return (
    <Link
      href="/productos"
      className="text-sm text-slate-600 hover:text-slate-900 hover:underline"
    >
      ← Volver a productos
    </Link>
  );
}
