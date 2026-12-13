import Link from "next/link";
import { EtiquetaMovimiento } from "@/components/etiqueta-movimiento";
import { Vacio } from "@/components/estados";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Fecha</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead className="text-right">Cantidad</TableHead>
          <TableHead>Origen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {movimientos.map((movimiento) => (
          <TableRow key={movimiento.id}>
            <TableCell className="text-muted-foreground">
              {formatearFecha(movimiento.fecha)}
            </TableCell>
            <TableCell>
              <EtiquetaMovimiento tipo={movimiento.tipo} />
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {movimiento.cantidad}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {/* Una reserva, liberación o salida viene de una solicitud; una entrada, no. */}
              {movimiento.solicitudId ? (
                <Link
                  href={`/solicitudes/${movimiento.solicitudId}`}
                  className="font-medium text-primary hover:underline"
                >
                  {movimiento.solicitudCodigo}
                </Link>
              ) : (
                (movimiento.nota ?? "Entrada de mercancía")
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
