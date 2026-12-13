"use client";

import {
  ClipboardListIcon,
  LayoutDashboardIcon,
  PackageIcon,
  PlusIcon,
  WarehouseIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";

const SECCIONES = [
  { href: "/", texto: "Dashboard", icono: LayoutDashboardIcon },
  { href: "/productos", texto: "Productos", icono: PackageIcon },
  { href: "/solicitudes", texto: "Solicitudes", icono: ClipboardListIcon },
];

/**
 * Menú lateral (sidebar de shadcn/ui). En escritorio se colapsa a solo íconos
 * (Ctrl/Cmd + B o el botón de la barra superior); en móvil se abre como panel.
 * Es componente de cliente porque necesita la ruta actual (usePathname) para
 * marcar la sección activa.
 */
export function MenuLateral() {
  const rutaActual = usePathname();

  // "/solicitudes/nueva" tiene su propio acceso: no marca también "Solicitudes".
  const estaActivo = (href: string) =>
    href === "/"
      ? rutaActual === "/"
      : rutaActual.startsWith(href) && rutaActual !== "/solicitudes/nueva";

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <WarehouseIcon className="size-4" aria-hidden="true" />
                </span>
                <span className="grid leading-tight">
                  <span className="font-semibold">Inventario</span>
                  <span className="text-xs text-muted-foreground">
                    y despachos
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>General</SidebarGroupLabel>
          <SidebarGroupContent>
            {/* <nav> para que los lectores de pantalla lo anuncien como navegación. */}
            <nav aria-label="Secciones">
              <SidebarMenu>
                {SECCIONES.map(({ href, texto, icono: Icono }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      asChild
                      isActive={estaActivo(href)}
                      tooltip={texto}
                    >
                      <Link
                        href={href}
                        aria-current={estaActivo(href) ? "page" : undefined}
                      >
                        <Icono aria-hidden="true" />
                        <span>{texto}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Acciones</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={rutaActual === "/solicitudes/nueva"}
                  tooltip="Nueva solicitud"
                >
                  <Link href="/solicitudes/nueva">
                    <PlusIcon aria-hidden="true" />
                    <span>Nueva solicitud</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
