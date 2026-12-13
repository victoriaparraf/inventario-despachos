"use client";

import { BoxesIcon, LockIcon, PackageCheckIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { Cargando, MensajeError } from "@/components/estados";
import { FormularioEntrada } from "@/components/formulario-entrada";
import { Seccion } from "@/components/seccion";
import { TablaMovimientos } from "@/components/tabla-movimientos";
import { TarjetaIndicador } from "@/components/tarjeta-indicador";
import { api } from "@/lib/api";
import { useDatos } from "@/lib/use-datos";

const VOLVER = { href: "/productos", texto: "Volver a productos" };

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
      <>
        <EncabezadoPagina titulo="Producto" volver={VOLVER} />
        <MensajeError
          mensaje={producto.error ?? "Sin datos."}
          onReintentar={producto.recargar}
        />
      </>
    );
  }

  const p = producto.datos;
  return (
    <>
      <EncabezadoPagina
        titulo={p.nombre}
        descripcion={
          <>
            <span className="font-medium text-foreground">{p.codigo}</span>
            {p.descripcion && <> · {p.descripcion}</>}
          </>
        }
        volver={VOLVER}
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TarjetaIndicador
            titulo="Físico"
            valor={p.fisico}
            descripcion="En el almacén"
            icono={BoxesIcon}
            tono="marca"
          />
          <TarjetaIndicador
            titulo="Reservado"
            valor={p.reservado}
            descripcion="Comprometido por solicitudes confirmadas"
            icono={LockIcon}
            tono="ambar"
          />
          <TarjetaIndicador
            titulo="Disponible"
            valor={p.disponible}
            descripcion="Físico − reservado"
            icono={PackageCheckIcon}
            tono={p.disponible === 0 ? "rojo" : "verde"}
            resaltar={p.disponible === 0}
          />
        </div>

        {/* En pantallas grandes: formulario a la izquierda (1/3) e historial a la derecha (2/3). */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <Seccion
            titulo="Registrar entrada"
            descripcion="Suma unidades al físico."
          >
            <FormularioEntrada
              productoId={p.id}
              onRegistrada={alRegistrarEntrada}
            />
          </Seccion>
          <Seccion titulo="Historial de movimientos" className="lg:col-span-2">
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
    </>
  );
}
