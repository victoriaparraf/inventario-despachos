/** Un número grande con su título, para los indicadores del dashboard. */
export function TarjetaIndicador({
  titulo,
  valor,
  descripcion,
  resaltar = false,
}: {
  titulo: string;
  valor: number;
  descripcion: string;
  /** Pinta el número en ámbar para llamar la atención (por ejemplo, un disponible en 0). */
  resaltar?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
      <p className="text-sm font-medium text-slate-500">{titulo}</p>
      <p
        className={`mt-2 text-2xl font-semibold sm:text-3xl ${
          resaltar ? "text-amber-600" : "text-slate-900"
        }`}
      >
        {valor}
      </p>
      <p className="mt-1 text-xs text-slate-500">{descripcion}</p>
    </div>
  );
}
