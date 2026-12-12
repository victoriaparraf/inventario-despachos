"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENLACES = [
  { href: "/", texto: "Dashboard" },
  { href: "/productos", texto: "Productos" },
  { href: "/solicitudes", texto: "Solicitudes" },
];

/**
 * Menú de navegación. Es componente de cliente ("use client") porque necesita
 * saber en qué ruta está el navegador (usePathname) para resaltar la sección activa.
 */
export function MenuPrincipal() {
  const rutaActual = usePathname();

  const estaActivo = (href: string) =>
    href === "/" ? rutaActual === "/" : rutaActual.startsWith(href);

  return (
    <nav className="flex gap-1">
      {ENLACES.map((enlace) => (
        <Link
          key={enlace.href}
          href={enlace.href}
          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            estaActivo(enlace.href)
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          {enlace.texto}
        </Link>
      ))}
    </nav>
  );
}
