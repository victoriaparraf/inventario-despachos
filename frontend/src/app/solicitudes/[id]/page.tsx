"use client";

import { AlertCircleIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { DialogoConfirmacion } from "@/components/dialogo-confirmacion";
import { EditarRenglones } from "@/components/editar-renglones";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { EtiquetaEstado } from "@/components/etiqueta-estado";
import { Cargando, MensajeError, Vacio } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ACCIONES_POR_ESTADO, TEXTO_ACCION } from "@/lib/acciones-solicitud";
import { type AccionSolicitud, api, ErrorDeApi } from "@/lib/api";
import { invalidarCatalogo } from "@/lib/catalogo-productos";
import { formatearFecha, NOMBRE_ESTADO } from "@/lib/formato";
import type { FaltanteDeInventario, SolicitudDetalle } from "@/lib/tipos";
import { useDatos } from "@/lib/use-datos";
import { cn } from "@/lib/utils";

const VOLVER = { href: "/solicitudes", texto: "Volver a solicitudes" };

/**
 * Pantalla "/solicitudes/[id]" (CU-05, CU-06, CU-07, CU-08): la solicitud con sus
 * renglones e historial, y los botones para confirmarla, cancelarla o despacharla.
 * Distribución: renglones a la izquierda; resumen e historial a la derecha.
 */
export default function PaginaSolicitud() {
  const { id } = useParams<{ id: string }>();
  const cargar = useCallback(() => api.obtenerSolicitud(id), [id]);
  const { datos, error, cargando, recargar } = useDatos(cargar);

  // La acción que se está ejecutando (para deshabilitar los botones) y su error.
  const [enCurso, setEnCurso] = useState<AccionSolicitud | null>(null);
  const [errorAccion, setErrorAccion] = useState<ErrorDeApi | null>(null);
  const [editando, setEditando] = useState(false);
  // La acción que espera confirmación en el diálogo (null = diálogo cerrado).
  const [porConfirmar, setPorConfirmar] = useState<AccionSolicitud | null>(
    null,
  );

  /** Al pulsar un botón: si la acción no se puede deshacer, primero se pregunta. */
  function pedirAccion(accion: AccionSolicitud) {
    if (TEXTO_ACCION[accion].confirmacion) setPorConfirmar(accion);
    else void ejecutar(accion);
  }

  async function ejecutar(accion: AccionSolicitud) {
    setEnCurso(accion);
    setErrorAccion(null);
    try {
      await api.cambiarEstado(id, accion);
      invalidarCatalogo(); // reservar, liberar o despachar cambia existencias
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
      <>
        <EncabezadoPagina titulo="Solicitud" volver={VOLVER} />
        <MensajeError mensaje={error ?? "Sin datos."} onReintentar={recargar} />
      </>
    );
  }

  const acciones = ACCIONES_POR_ESTADO[datos.estado];
  const textoDialogo = porConfirmar ? TEXTO_ACCION[porConfirmar] : null;

  return (
    <>
      <EncabezadoPagina
        titulo={datos.codigo}
        extra={<EtiquetaEstado estado={datos.estado} />}
        descripcion={`Pedida por ${datos.solicitante}`}
        volver={VOLVER}
        acciones={
          !editando &&
          acciones.map((accion) => (
            <Button
              key={accion}
              type="button"
              variant={TEXTO_ACCION[accion].peligrosa ? "outline" : "default"}
              onClick={() => pedirAccion(accion)}
              // Deshabilitados mientras hay una acción en curso (evita el doble clic).
              // La protección real es el backend: una segunda petición recibe 409.
              disabled={enCurso !== null}
              className={cn(
                TEXTO_ACCION[accion].peligrosa &&
                  "text-destructive hover:bg-destructive/10 hover:text-destructive",
              )}
            >
              {enCurso === accion
                ? TEXTO_ACCION[accion].enCurso
                : TEXTO_ACCION[accion].boton}
            </Button>
          ))
        }
      />

      {textoDialogo && porConfirmar && textoDialogo.confirmacion && (
        <DialogoConfirmacion
          abierto
          onCambiarAbierto={(abierto) => !abierto && setPorConfirmar(null)}
          titulo={textoDialogo.confirmacion.titulo}
          descripcion={textoDialogo.confirmacion.descripcion}
          textoConfirmar={textoDialogo.boton}
          peligroso={textoDialogo.peligrosa}
          onConfirmar={() => void ejecutar(porConfirmar)}
        />
      )}

      {errorAccion && (
        <div className="mb-6">
          <ErrorDeAccion error={errorAccion} solicitud={datos} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Seccion
          titulo="Productos"
          className="lg:col-span-2"
          accion={
            // Solo un borrador se edita (D-01).
            datos.estado === "BORRADOR" &&
            !editando && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setErrorAccion(null);
                  setEditando(true);
                }}
              >
                <PencilIcon aria-hidden="true" data-icon="inline-start" />
                Editar
              </Button>
            )
          }
        >
          {editando ? (
            <EditarRenglones
              solicitud={datos}
              onTerminar={(guardado) => {
                setEditando(false);
                if (guardado) recargar();
              }}
            />
          ) : (
            <TablaRenglones solicitud={datos} />
          )}
        </Seccion>

        <div className="space-y-6">
          <Seccion titulo="Resumen">
            <dl className="space-y-3 text-sm">
              <Dato etiqueta="Estado">{NOMBRE_ESTADO[datos.estado]}</Dato>
              <Dato etiqueta="Solicitante">{datos.solicitante}</Dato>
              <Dato etiqueta="Observaciones">{datos.observaciones ?? "—"}</Dato>
              <Dato etiqueta="Creada">{formatearFecha(datos.creadoEn)}</Dato>
              <Dato etiqueta="Actualizada">
                {formatearFecha(datos.actualizadoEn)}
              </Dato>
            </dl>
          </Seccion>

          <Seccion titulo="Historial">
            {/* De la creación al estado actual (RF-10), como línea de tiempo. */}
            <ol className="relative space-y-5 border-l pl-5">
              {datos.historial.map((cambio, i) => (
                <li key={i} className="relative text-sm">
                  <span
                    className={cn(
                      "absolute top-1 -left-[25px] size-2.5 rounded-full ring-4 ring-card",
                      i === datos.historial.length - 1
                        ? "bg-primary"
                        : "bg-muted-foreground/40",
                    )}
                    aria-hidden="true"
                  />
                  <p className="font-medium">
                    {cambio.estadoAnterior
                      ? `${NOMBRE_ESTADO[cambio.estadoAnterior]} → ${NOMBRE_ESTADO[cambio.estadoNuevo]}`
                      : "Creada como borrador"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatearFecha(cambio.fecha)}
                  </p>
                </li>
              ))}
            </ol>
          </Seccion>
        </div>
      </div>
    </>
  );
}

/** Una fila etiqueta / valor del resumen. */
function Dato({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function TablaRenglones({ solicitud }: { solicitud: SolicitudDetalle }) {
  if (solicitud.detalles.length === 0) {
    return <Vacio texto="La solicitud todavía no tiene productos." />;
  }
  const totalUnidades = solicitud.detalles.reduce((s, r) => s + r.cantidad, 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Producto</TableHead>
          <TableHead className="text-right">Cantidad</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {solicitud.detalles.map((renglon) => (
          <TableRow key={renglon.productoId}>
            <TableCell>
              <Link
                href={`/productos/${renglon.productoId}`}
                className="font-medium text-primary hover:underline"
              >
                {renglon.productoCodigo}
              </Link>{" "}
              <span className="text-muted-foreground">
                {renglon.productoNombre}
              </span>
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {renglon.cantidad}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>
            {solicitud.detalles.length}{" "}
            {solicitud.detalles.length === 1 ? "producto" : "productos"}
          </TableCell>
          <TableCell className="text-right tabular-nums">
            {totalUnidades} unidades
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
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
    <Alert variant="destructive" className="border-destructive/30">
      <AlertCircleIcon aria-hidden="true" />
      <AlertTitle>{error.message}</AlertTitle>
      {faltantes.length > 0 && (
        <AlertDescription>
          <ul className="list-disc pl-5">
            {faltantes.map((f) => (
              <li key={f.productoId}>
                {codigoDe(f.productoId)}: pides {f.solicitado}, hay{" "}
                {f.disponible} disponibles.
              </li>
            ))}
          </ul>
          <p>
            No se reservó nada. Ajusta las cantidades o registra una entrada y
            vuelve a confirmar.
          </p>
        </AlertDescription>
      )}
    </Alert>
  );
}
