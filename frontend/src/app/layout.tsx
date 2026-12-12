import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MenuPrincipal } from "@/components/menu-principal";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inventario y despachos",
  description: "Gestión de inventario y solicitudes de despacho",
};

/**
 * Layout raíz: el marco común de TODAS las pantallas (cabecera con el menú).
 * Next.js mete cada página en `children`. Al navegar entre páginas, el layout
 * no se vuelve a dibujar: solo cambia el contenido.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <header className="border-b border-slate-200 bg-white">
          {/* En móvil, título y menú uno debajo del otro; desde sm (640px), en una fila. */}
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-lg font-semibold">
              Inventario y despachos
            </span>
            <MenuPrincipal />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
