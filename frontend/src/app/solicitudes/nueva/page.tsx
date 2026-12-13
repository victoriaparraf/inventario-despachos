"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  aRenglonesNuevos,
  EditorRenglones,
  nuevoRenglon,
  type RenglonEnEdicion,
  renglonesValidos,
} from "@/components/editor-renglones";
import { EncabezadoPagina } from "@/components/encabezado-pagina";
import { Cargando, MensajeError } from "@/components/estados";
import { Seccion } from "@/components/seccion";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, ErrorDeApi } from "@/lib/api";
import { obtenerCatalogo } from "@/lib/catalogo-productos";
import { useDatos } from "@/lib/use-datos";
import { validarLargo } from "@/lib/validaciones";

/**
 * Pantalla "/solicitudes/nueva" (CU-04): arma un borrador.
 * Crear un borrador NO toca el inventario (RN-02): reservar es al confirmar.
 */
export default function PaginaNuevaSolicitud() {
  const router = useRouter();
  // La lista de productos para elegir en cada renglón (catálogo compartido).
  const productos = useDatos(obtenerCatalogo);

  const [solicitante, setSolicitante] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [renglones, setRenglones] = useState<RenglonEnEdicion[]>(() => [
    nuevoRenglon(),
  ]);
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorSolicitante = intentado
    ? solicitante.trim() === ""
      ? "Indica quién pide la mercancía."
      : validarLargo(solicitante, 120)
    : null;
  const errorObservaciones = validarLargo(observaciones, 2000);

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setIntentado(true);
    if (
      solicitante.trim() === "" ||
      validarLargo(solicitante, 120) ||
      errorObservaciones ||
      !renglonesValidos(renglones)
    ) {
      return; // los errores ya se ven bajo cada campo
    }

    setEnviando(true);
    setError(null);
    try {
      const creada = await api.crearSolicitud({
        solicitante: solicitante.trim(),
        observaciones: observaciones.trim() || undefined,
        detalles: aRenglonesNuevos(renglones),
      });
      // Navega al detalle de la solicitud recién creada, donde se puede confirmar.
      router.push(`/solicitudes/${creada.id}`);
    } catch (e) {
      setError(e instanceof ErrorDeApi ? e.message : "Error inesperado.");
      setEnviando(false);
    }
  }

  const encabezado = (
    <EncabezadoPagina
      titulo="Nueva solicitud"
      descripcion="Se guarda como borrador: todavía no reserva mercancía."
      volver={{ href: "/solicitudes", texto: "Volver a solicitudes" }}
    />
  );

  if (productos.cargando)
    return (
      <>
        {encabezado}
        <Cargando />
      </>
    );
  if (productos.error || !productos.datos) {
    return (
      <>
        {encabezado}
        <MensajeError
          mensaje={productos.error ?? "Sin datos."}
          onReintentar={productos.recargar}
        />
      </>
    );
  }

  return (
    <>
      {encabezado}
      <form onSubmit={guardar} noValidate>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <Seccion titulo="Datos" descripcion="Quién pide y para qué.">
            <FieldGroup className="gap-4">
              <Field data-invalid={!!errorSolicitante || undefined}>
                <FieldLabel htmlFor="solicitante">Solicitante</FieldLabel>
                <Input
                  id="solicitante"
                  value={solicitante}
                  onChange={(e) => setSolicitante(e.target.value)}
                  placeholder="Tienda, cliente o área que pide"
                  aria-invalid={!!errorSolicitante || undefined}
                  aria-describedby={
                    errorSolicitante ? "solicitante-error" : undefined
                  }
                />
                {errorSolicitante && (
                  <FieldError id="solicitante-error">
                    {errorSolicitante}
                  </FieldError>
                )}
              </Field>
              <Field data-invalid={!!errorObservaciones || undefined}>
                <FieldLabel htmlFor="observaciones">
                  Observaciones{" "}
                  <span className="font-normal text-muted-foreground">
                    (opcional)
                  </span>
                </FieldLabel>
                <Textarea
                  id="observaciones"
                  rows={3}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Destino, horario de entrega…"
                  aria-invalid={!!errorObservaciones || undefined}
                  aria-describedby={
                    errorObservaciones ? "observaciones-error" : undefined
                  }
                />
                {errorObservaciones && (
                  <FieldError id="observaciones-error">
                    {errorObservaciones}
                  </FieldError>
                )}
              </Field>
            </FieldGroup>
          </Seccion>

          <Seccion
            titulo="Productos"
            descripcion="Busca cada producto por código o nombre."
            className="lg:col-span-2"
          >
            <EditorRenglones
              productos={productos.datos}
              renglones={renglones}
              onChange={setRenglones}
              mostrarErrores={intentado}
            />
          </Seccion>
        </div>

        {error && (
          <div className="mt-6">
            <MensajeError titulo="No se guardó la solicitud" mensaje={error} />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/solicitudes")}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar borrador"}
          </Button>
        </div>
      </form>
    </>
  );
}
