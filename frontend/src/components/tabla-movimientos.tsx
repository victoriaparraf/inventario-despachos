import Link from "next/link";
import { EtiquetaMovimiento } from "@/components/etiqueta-movimiento";
import { Vacio } from "@/components/estados";
import { formatearFecha } from "@/lib/formato";
import type { Movimiento } from "@/lib/tipos";

/** Historial de movimientos de un producto (CU-03), del más reciente al más antiguo. */
export function TablaMovimientos({
  movimientos,
}: {
  movimientos: Movimiento[];
}) {
  if (movimientos.length === 0) {
    return <Vacio texto="Este producto todavía no tiene movimientos." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="pb-2 pr-4 font-medium">Fecha</th>
            <th className="pb-2 pr-4 font-medium">Tipo</th>
            <th className="pb-2 pr-4 text-right font-medium">Cantidad</th>
            <th className="pb-2 font-medium">Origen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {movimientos.map((movimiento) => (
            <tr key={movimiento.id}>
              <td className="whitespace-nowrap py-2 pr-4 text-slate-600">
                {formatearFecha(movimiento.fecha)}
              </td>
              <td className="py-2 pr-4">
                <EtiquetaMovimiento tipo={movimiento.tipo} />
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {movimiento.cantidad}
              </td>
              <td className="py-2 text-slate-600">
                {/* Una reserva, liberación o salida viene de una solicitud; una entrada, no. */}
                {movimiento.solicitudId ? (
                  <Link
                    href={`/solicitudes/${movimiento.solicitudId}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    {movimiento.solicitudCodigo}
                  </Link>
                ) : (
                  (movimiento.nota ?? "Entrada de mercancía")
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
