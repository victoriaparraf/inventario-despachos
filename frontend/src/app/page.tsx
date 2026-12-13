"use client";

import {
  ArrowRightIcon,
  PackageIcon,
  PackageXIcon,
  PlusIcon,
  TimerIcon,
  TruckIcon,
} from "lucide-react";
import Link from "next/link";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { EtiquetaMovimiento } from "@/components/etiqueta-movimiento";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { TarjetaIndicador } from "@/components/tarjeta-indicador";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatearFecha } from "@/lib/formato";
import { useDatos } from "@/lib/use-datos";

/**
 * Pantalla "/" (CU-09): los indicadores de RF-12.
 * Es componente de cliente: pide los datos desde el navegador al abrirse.
 */
export default function PaginaDashboard() {
  const { datos, error, cargando, recargar } = useDatos(api.obtenerDashboard);

  const encabezado = (
    <EncabezadoPagina
      titulo="Dashboard"
      descripcion="Estado del inventario y de las solicitudes de despacho."
      acciones={
        <Button asChild>
          <Link href="/solicitudes/nueva">
            <PlusIcon aria-hidden="true" data-icon="inline-start" />
            Nueva solicitud
          </Link>
        </Button>
      }
    />
  );

  if (cargando)
    return (
      <>
        {encabezado}
        <Cargando />
      </>
    );
  if (error || !datos) {
    return (
      <>
        {encabezado}
        <MensajeError mensaje={error ?? "Sin datos."} onReintentar={recargar} />
      </>
    );
  }

  const sinDisponibilidad = datos.productosSinDisponibilidad.length;

  return (
    <>
      {encabezado}
      <div className="space-y-6">
        {/* 2 columnas en móvil y 4 desde lg (1024px o más de ancho). */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <TarjetaIndicador
            titulo="Pendientes de despacho"
            valor={datos.solicitudesPendientes}
            descripcion="Confirmadas, con mercancía reservada"
            icono={TimerIcon}
            tono="ambar"
          />
          <TarjetaIndicador
            titulo="Despachadas"
            valor={datos.solicitudesDespachadas}
            descripcion="Ya salieron del almacén"
            icono={TruckIcon}
            tono="verde"
          />
          <TarjetaIndicador
            titulo="Productos"
            valor={datos.totalProductos}
            descripcion="Registrados en el inventario"
            icono={PackageIcon}
            tono="marca"
          />
          <TarjetaIndicador
            titulo="Sin disponibilidad"
            valor={sinDisponibilidad}
            descripcion="Productos con disponible 0"
            icono={PackageXIcon}
            tono={sinDisponibilidad > 0 ? "rojo" : "gris"}
            resaltar={sinDisponibilidad > 0}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Ocupa 2 de las 3 columnas en pantallas grandes. */}
          <Seccion
            titulo="Últimos movimientos"
            className="lg:col-span-2"
            accion={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/productos">
                  Ver productos
                  <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
                </Link>
              </Button>
            }
          >
            {datos.ultimosMovimientos.length === 0 ? (
              <Vacio texto="Todavía no hay movimientos." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead>Solicitud</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {datos.ultimosMovimientos.map((movimiento) => (
                    <TableRow key={movimiento.id}>
                      <TableCell className="text-muted-foreground">
                        {formatearFecha(movimiento.fecha)}
                      </TableCell>
                      <TableCell>
                        <EtiquetaMovimiento tipo={movimiento.tipo} />
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {movimiento.productoCodigo}
                        </span>{" "}
                        <span className="text-muted-foreground">
                          {movimiento.productoNombre}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {movimiento.cantidad}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {movimiento.solicitudCodigo ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Seccion>

          <Seccion
            titulo="Sin disponibilidad"
            descripcion="Necesitan una entrada de mercancía."
          >
            {sinDisponibilidad === 0 ? (
              <Vacio texto="Todos los productos tienen disponible." />
            ) : (
              <ul className="space-y-2">
                {datos.productosSinDisponibilidad.map((producto) => (
                  <li key={producto.id}>
                    <Link
                      href={`/productos/${producto.id}`}
                      className="block rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-medium">{producto.codigo}</span>
                        <span className="text-xs font-medium text-red-600 dark:text-red-400">
                          Disponible 0
                        </span>
                      </span>
                      <span className="block text-sm">{producto.nombre}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Físico {producto.fisico} · Reservado{" "}
                        {producto.reservado}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Seccion>
        </div>
      </div>
    </>
  );
}
