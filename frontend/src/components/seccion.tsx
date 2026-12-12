import type { ReactNode } from "react";

/** Recuadro blanco con título, para agrupar contenido dentro de una pantalla. */
export function Seccion({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <h2 className="border-b border-slate-200 px-5 py-3 text-base font-semibold">
        {titulo}
      </h2>
      <div className="p-5">{children}</div>
    </section>
  );
}
