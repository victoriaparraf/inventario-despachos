import type { Producto } from "@/lib/tipos";

/**
 * Barra que muestra cómo se reparte el físico: disponible y reservado.
 * Es solo visual (aria-hidden): los números exactos están en la misma fila.
 */
export function BarraExistencias({ producto }: { producto: Producto }) {
  const { fisico, reservado, disponible } = producto;
  const porcentaje = (n: number) => (fisico > 0 ? (n / fisico) * 100 : 0);

  return (
    <div
      className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
      aria-hidden="true"
    >
      <div
        className="bg-emerald-500"
        style={{ width: `${porcentaje(disponible)}%` }}
      />
      <div
        className="bg-amber-400"
        style={{ width: `${porcentaje(reservado)}%` }}
      />
    </div>
  );
}
