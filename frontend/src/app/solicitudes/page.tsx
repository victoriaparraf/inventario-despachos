"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { EtiquetaEstado } from "@/components/etiqueta-estado";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatearFecha, NOMBRE_ESTADO } from "@/lib/formato";
import type { EstadoSolicitud } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";
import { cn } from "@/lib/utils";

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
    <>
      <EncabezadoPagina
        titulo="Solicitudes"
        descripcion="Pedidos de mercancía, desde el borrador hasta el despacho."
        acciones={
          <Button asChild>
            <Link href="/solicitudes/nueva">
              <PlusIcon aria-hidden="true" data-icon="inline-start" />
              Nueva solicitud
            </Link>
          </Button>
        }
      />

      {/* Filtro: botones con aria-pressed, así el lector de pantalla dice cuál está activo. */}
      <div
        className="mb-4 inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1"
        role="group"
        aria-label="Filtrar por estado"
      >
        {FILTROS.map((filtro) => (
          <Button
            key={filtro ?? "TODAS"}
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEstado(filtro)}
            aria-pressed={estado === filtro}
            className={cn(
              "text-muted-foreground",
              estado === filtro &&
                "bg-background text-foreground shadow-xs hover:bg-background",
            )}
          >
            {filtro ? NOMBRE_ESTADO[filtro] : "Todas"}
          </Button>
        ))}
      </div>

      <Card className="py-0 shadow-xs">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <div className="p-4">
            <MensajeError mensaje={error} onReintentar={recargar} />
          </div>
        ) : !datos || datos.length === 0 ? (
          <Vacio
            texto={
              estado
                ? `No hay solicitudes en estado ${NOMBRE_ESTADO[estado].toLowerCase()}.`
                : "Todavía no hay solicitudes."
            }
          />
        ) : (
          <Table>
            <caption className="sr-only">Solicitudes de despacho</caption>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="pl-4">Código</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Solicitante</TableHead>
                <TableHead className="text-right">Productos</TableHead>
                <TableHead className="pr-4">Actualizada</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {datos.map((solicitud) => (
                <TableRow key={solicitud.id}>
                  <TableCell className="pl-4 font-medium">
                    <Link
                      href={`/solicitudes/${solicitud.id}`}
                      className="text-primary hover:underline"
                    >
                      {solicitud.codigo}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <EtiquetaEstado estado={solicitud.estado} />
                  </TableCell>
                  <TableCell>{solicitud.solicitante}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {solicitud.totalRenglones}
                  </TableCell>
                  <TableCell className="pr-4 text-muted-foreground">
                    {formatearFecha(solicitud.actualizadoEn)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
