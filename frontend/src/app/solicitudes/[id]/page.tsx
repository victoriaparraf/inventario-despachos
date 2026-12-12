"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { EditarRenglones } from "@/components/editar-renglones";
import { EtiquetaEstado } from "@/components/etiqueta-estado";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { ACCIONES_POR_ESTADO, TEXTO_ACCION } from "@/lib/acciones-solicitud";
import { type AccionSolicitud, api, ErrorDeApi } from "@/lib/api";
import { formatearFecha, NOMBRE_ESTADO } from "@/lib/formato";
import type { FaltanteDeInventario, SolicitudDetalle } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";

/**
 * Pantalla "/solicitudes/[id]" (CU-05, CU-06, CU-07, CU-08): la solicitud con sus
 * renglones e historial, y los botones para confirmarla, cancelarla o despacharla.
 */
export default function PaginaSolicitud() {
  const { id } = useParams<{ id: string }>();
  const cargar = useCallback(() => api.obtenerSolicitud(id), [id]);
  const { datos, error, cargando, recargar } = useDatos(cargar);

  // La acción que se está ejecutando (para deshabilitar los botones) y su error.
  const [enCurso, setEnCurso] = useState<AccionSolicitud | null>(null);
  const [errorAccion, setErrorAccion] = useState<ErrorDeApi | null>(null);
  const [editando, setEditando] = useState(false);

  async function ejecutar(accion: AccionSolicitud) {
    const pregunta = TEXTO_ACCION[accion].pregunta;
    // window.confirm muestra el cuadro "Aceptar / Cancelar" del navegador.
    if (pregunta && !window.confirm(pregunta)) return;

    setEnCurso(accion);
    setErrorAccion(null);
    try {
      await api.cambiarEstado(id, accion);
    } catch (e) {
      setErrorAccion(
        e instanceof ErrorDeApi
          ? e
          : new ErrorDeApi(0, "ERROR", "Error inesperado."),
      );
    } finally {
      setEnCurso(null);
      // Se vuelve a pedir SIEMPRE, también tras un 409: si otra persona cambió la
      // solicitud mientras tanto, la pantalla muestra su estado real.
      recargar();
    }
  }

  if (cargando && !datos) return <Cargando />;
  if (error || !datos) {
    return (
      <div className="space-y-4">
        <VolverASolicitudes />
        <MensajeError mensaje={error ?? "Sin datos."} onReintentar={recargar} />
      </div>
    );
  }

  const acciones = ACCIONES_POR_ESTADO[datos.estado];

  return (
    <div className="space-y-6">
      <div>
        <VolverASolicitudes />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{datos.codigo}</h1>
          <EtiquetaEstado estado={datos.estado} />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Solicitante: <span className="font-medium">{datos.solicitante}</span>
          {datos.observaciones && <> · {datos.observaciones}</>}
        </p>
      </div>

      {acciones.length > 0 && !editando && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {acciones.map((accion) => (
            <button
              key={accion}
              type="button"
              onClick={() => ejecutar(accion)}
              // Deshabilitados mientras hay una acción en curso (evita el doble clic).
              // La protección real es el backend: una segunda petición recibe 409.
              disabled={enCurso !== null}
              className={`rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 ${
                accion === "cancelar"
                  ? "border border-red-300 bg-white text-red-700 hover:bg-red-50"
                  : "bg-slate-900 text-white hover:bg-slate-700"
              }`}
            >
              {enCurso === accion
                ? TEXTO_ACCION[accion].enCurso
                : TEXTO_ACCION[accion].boton}
            </button>
          ))}
        </div>
      )}

      {errorAccion && <ErrorDeAccion error={errorAccion} solicitud={datos} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Seccion titulo="Productos">
            {editando ? (
              <EditarRenglones
                solicitud={datos}
                onTerminar={(guardado) => {
                  setEditando(false);
                  if (guardado) recargar();
                }}
              />
            ) : (
              <>
                <TablaRenglones solicitud={datos} />
                {/* Solo un borrador se edita (D-01). */}
                {datos.estado === "BORRADOR" && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorAccion(null);
                      setEditando(true);
                    }}
                    className="mt-4 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
                  >
                    Editar productos
                  </button>
                )}
              </>
            )}
          </Seccion>
        </div>

        <Seccion titulo="Historial de estados">
          {/* De la creación al estado actual (RF-10). */}
          <ol className="space-y-3">
            {datos.historial.map((cambio, i) => (
              <li key={i} className="text-sm">
                <p className="font-medium">
                  {cambio.estadoAnterior
                    ? `${NOMBRE_ESTADO[cambio.estadoAnterior]} → ${NOMBRE_ESTADO[cambio.estadoNuevo]}`
                    : "Creada como borrador"}
                </p>
                <p className="text-xs text-slate-500">
                  {formatearFecha(cambio.fecha)}
                </p>
              </li>
            ))}
          </ol>
        </Seccion>
      </div>
    </div>
  );
}

function TablaRenglones({ solicitud }: { solicitud: SolicitudDetalle }) {
  if (solicitud.detalles.length === 0) {
    return <Vacio texto="La solicitud todavía no tiene productos." />;
  }
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs uppercase text-slate-500">
        <tr>
          <th className="pb-2 pr-4 font-medium">Producto</th>
          <th className="pb-2 text-right font-medium">Cantidad</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {solicitud.detalles.map((renglon) => (
          <tr key={renglon.productoId}>
            <td className="py-2 pr-4">
              <Link
                href={`/productos/${renglon.productoId}`}
                className="font-medium hover:underline"
              >
                {renglon.productoCodigo}
              </Link>{" "}
              <span className="text-slate-500">{renglon.productoNombre}</span>
            </td>
            <td className="py-2 text-right tabular-nums">{renglon.cantidad}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Muestra el error de una acción. Si faltó inventario al confirmar (409
 * INVENTARIO_INSUFICIENTE), lista qué productos no alcanzan (RN-07).
 */
function ErrorDeAccion({
  error,
  solicitud,
}: {
  error: ErrorDeApi;
  solicitud: SolicitudDetalle;
}) {
  const faltantes =
    error.codigo === "INVENTARIO_INSUFICIENTE"
      ? (error.detalles as FaltanteDeInventario[])
      : [];
  const codigoDe = (productoId: string) =>
    solicitud.detalles.find((d) => d.productoId === productoId)
      ?.productoCodigo ?? productoId;

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      role="alert"
    >
      <p className="font-medium">{error.message}</p>
      {faltantes.length > 0 && (
        <>
          <ul className="mt-2 list-disc pl-5">
            {faltantes.map((f) => (
              <li key={f.productoId}>
                {codigoDe(f.productoId)}: pides {f.solicitado}, hay{" "}
                {f.disponible} disponibles.
              </li>
            ))}
          </ul>
          <p className="mt-2">
            No se reservó nada. Ajusta las cantidades o registra una entrada y
            vuelve a confirmar.
          </p>
        </>
      )}
    </div>
  );
}

function VolverASolicitudes() {
  return (
    <Link
      href="/solicitudes"
      className="text-sm text-slate-600 hover:text-slate-900 hover:underline"
    >
      ← Volver a solicitudes
    </Link>
  );
}
