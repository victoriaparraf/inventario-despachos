"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

const NOMBRE_SEGMENTO: Record<string, string> = {
  productos: "Productos",
  solicitudes: "Solicitudes",
  nueva: "Nueva",
};

/**
 * Arma las migas de pan a partir de la ruta:
 * "/solicitudes/abc-123" → Dashboard › Solicitudes › Detalle.
 * Un segmento que no está en el mapa es un id: se muestra como "Detalle".
 */
function migasDe(ruta: string) {
  const segmentos = ruta.split("/").filter(Boolean);
  return [
    { href: "/", texto: "Dashboard" },
    ...segmentos.map((segmento, i) => ({
      href: "/" + segmentos.slice(0, i + 1).join("/"),
      texto: NOMBRE_SEGMENTO[segmento] ?? "Detalle",
    })),
  ];
}

/** Barra de arriba del contenido: botón para colapsar el menú y migas de pan. */
export function BarraSuperior() {
  const migas = migasDe(usePathname());

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-2 data-vertical:h-4 data-vertical:self-center"
      />
      <Breadcrumb>
        <BreadcrumbList>
          {migas.map((miga, i) => (
            <Fragment key={miga.href}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {i === migas.length - 1 ? (
                  <BreadcrumbPage>{miga.texto}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={miga.href}>{miga.texto}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
}
