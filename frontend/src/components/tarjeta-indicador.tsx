/** Un número grande con su título, para los indicadores del dashboard. */
export function TarjetaIndicador({
  titulo,
  valor,
  descripcion,
  destacado = false,
}: {
  titulo: string;
  valor: number;
  descripcion: string;
  /** Pinta el número en ámbar para llamar la atención (por ejemplo, productos agotados). */
  destacado?: boolean;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{titulo}</p>
      <p
        className={`mt-2 text-3xl font-semibold ${
          destacado && valor > 0 ? "text-amber-600" : "text-slate-900"
        }`}
      >
        {valor}
      </p>
      <p className="mt-1 text-xs text-slate-500">{descripcion}</p>
    </div>
  );
}
