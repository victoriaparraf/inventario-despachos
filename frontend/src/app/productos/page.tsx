"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { BarraExistencias } from "@/components/barra-existencias";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { useDatos } from "@/lib/use-datos";
import { cn } from "@/lib/utils";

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
    <>
      <EncabezadoPagina
        titulo="Productos"
        descripcion="Existencias de cada producto: físico, reservado y disponible."
      />

      <form
        onSubmit={buscar}
        role="search"
        className="mb-4 flex flex-col gap-2 sm:flex-row"
      >
        <InputGroup className="sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar por código o nombre…"
            aria-label="Buscar productos"
          />
        </InputGroup>
        <div className="flex gap-2">
          <Button type="submit">Buscar</Button>
          {busqueda && (
            <Button type="button" variant="outline" onClick={limpiar}>
              Limpiar
            </Button>
          )}
        </div>
      </form>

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
              busqueda
                ? `Ningún producto coincide con «${busqueda}».`
                : "No hay productos registrados."
            }
          />
        ) : (
          <Table>
            <caption className="sr-only">Productos con sus existencias</caption>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="pl-4">Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead className="text-right">Físico</TableHead>
                <TableHead className="text-right">Reservado</TableHead>
                <TableHead className="text-right">Disponible</TableHead>
                <TableHead className="w-32 pr-4">
                  <span className="sr-only">Proporción disponible</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {datos.map((producto) => (
                <TableRow key={producto.id}>
                  <TableCell className="pl-4 font-medium">
                    <Link
                      href={`/productos/${producto.id}`}
                      className="text-primary hover:underline"
                    >
                      {producto.codigo}
                    </Link>
                  </TableCell>
                  <TableCell>{producto.nombre}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {producto.fisico}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {producto.reservado}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-semibold tabular-nums",
                      producto.disponible === 0 &&
                        "text-red-600 dark:text-red-400",
                    )}
                  >
                    {producto.disponible}
                  </TableCell>
                  <TableCell className="pr-4">
                    <BarraExistencias producto={producto} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <p className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          Disponible
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full bg-amber-400"
            aria-hidden="true"
          />
          Reservado
        </span>
      </p>
    </>
  );
}
