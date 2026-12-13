import type { Metadata } from "next";
import { Geist } from "next/font/google";
import type { ReactNode } from "react";
import { BarraSuperior } from "@/components/barra-superior";
import { MenuLateral } from "@/components/menu-lateral";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import "./globals.css";

// Fuente del estilo de shadcn/ui. next/font la descarga al compilar y la sirve
// desde la propia app; la variable --font-sans es la que usa globals.css.
const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Inventario y despachos",
  description: "Gestión de inventario y solicitudes de despacho",
};

/**
 * Layout raíz: el marco común de TODAS las pantallas. A la izquierda el menú
 * lateral; a la derecha, un panel con la barra superior y el contenido.
 * Next.js mete cada página en `children`; al navegar, el marco no se vuelve a
 * dibujar, solo cambia el contenido.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={cn("font-sans", geist.variable)}>
      <body className="min-h-screen">
        {/* Primer elemento enfocable: con Tab, quien navega con teclado o lector
            de pantalla salta el menú y va directo al contenido. */}
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Saltar al contenido
        </a>
        {/* TooltipProvider: los íconos del menú muestran su nombre al colapsarlo. */}
        <TooltipProvider>
          <SidebarProvider>
            <MenuLateral />
            <SidebarInset>
              <BarraSuperior />
              <div
                id="contenido"
                tabIndex={-1}
                className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none md:px-8"
              >
                {children}
              </div>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
