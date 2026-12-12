/**
 * Los tres estados que toda pantalla muestra mientras pide datos:
 * cargando, error y vacío. Se reutilizan en todas las pantallas (DRY).
 */

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <p className="py-10 text-center text-sm text-slate-500" role="status">
      {texto}
    </p>
  );
}

export function MensajeError({
  mensaje,
  onReintentar,
}: {
  mensaje: string;
  onReintentar?: () => void;
}) {
  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      role="alert"
    >
      <p>{mensaje}</p>
      {onReintentar && (
        <button
          type="button"
          onClick={onReintentar}
          className="mt-3 rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="py-6 text-center text-sm text-slate-500">{texto}</p>;
}
