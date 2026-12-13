"use client";

import { CircleCheckIcon } from "lucide-react";
import { useState } from "react";
import { MensajeError } from "@/components/estados";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, ErrorDeApi } from "@/lib/api";
import { invalidarCatalogo } from "@/lib/catalogo-productos";
import { generarClaveIdempotencia } from "@/lib/clave-idempotencia";
import type { EntradaRegistrada } from "@/lib/tipos";
import { validarCantidad, validarLargo } from "@/lib/validaciones";

const LARGO_MAXIMO_NOTA = 500;

/**
 * Formulario para registrar mercancía que llega (CU-02).
 *
 * Clave de idempotencia (D-17): se genera UNA al abrir el formulario y se manda
 * en cada intento. Si el primer envío llegó al servidor pero la respuesta se
 * perdió, el reintento lleva la misma clave y la API no suma dos veces.
 * Solo después de un registro exitoso se genera una clave nueva.
 */
export function FormularioEntrada({
  productoId,
  onRegistrada,
}: {
  productoId: string;
  /** Avisa a la pantalla para que vuelva a pedir el producto y sus movimientos. */
  onRegistrada: (resultado: EntradaRegistrada) => void;
}) {
  const [cantidad, setCantidad] = useState("");
  const [nota, setNota] = useState("");
  // La función dentro de useState solo se ejecuta la primera vez.
  const [clave, setClave] = useState(() => generarClaveIdempotencia());
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  // Los errores de un campo vacío se muestran recién después del primer intento de envío.
  const [intentado, setIntentado] = useState(false);

  const errorCantidad =
    intentado || cantidad !== "" ? validarCantidad(cantidad) : null;
  const errorNota = validarLargo(nota, LARGO_MAXIMO_NOTA);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setExito(null);

    // Validación antes de enviar: evita un viaje al servidor que ya sabemos que falla.
    if (validarCantidad(cantidad) || errorNota) {
      setIntentado(true); // los mensajes aparecen bajo cada campo
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const resultado = await api.registrarEntrada(
        productoId,
        { cantidad: Number(cantidad), nota: nota.trim() || undefined },
        clave,
      );
      setExito(
        resultado.esNueva
          ? `Entrada registrada: +${resultado.movimiento.cantidad} unidades.`
          : "Esta entrada ya estaba registrada; no se sumó otra vez.",
      );
      setCantidad("");
      setNota("");
      setIntentado(false);
      setClave(generarClaveIdempotencia()); // la próxima entrada es otra operación
      invalidarCatalogo(); // cambió el disponible de este producto
      onRegistrada(resultado);
    } catch (e) {
      // Se conserva la misma clave: reintentar es seguro.
      // Este recuadro es para lo que responde la API (por ejemplo, 404 o sin conexión).
      setError(e instanceof ErrorDeApi ? e.message : "Error inesperado.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errorCantidad || undefined}>
          <FieldLabel htmlFor="cantidad">Cantidad que llegó</FieldLabel>
          <Input
            id="cantidad"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            aria-invalid={!!errorCantidad || undefined}
            aria-describedby={errorCantidad ? "cantidad-error" : undefined}
          />
          {errorCantidad && (
            <FieldError id="cantidad-error">{errorCantidad}</FieldError>
          )}
        </Field>

        <Field data-invalid={!!errorNota || undefined}>
          <FieldLabel htmlFor="nota">
            Nota{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </FieldLabel>
          <Textarea
            id="nota"
            rows={2}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Proveedor, factura, comentario…"
            aria-invalid={!!errorNota || undefined}
            aria-describedby="nota-ayuda"
          />
          {errorNota ? (
            <FieldError id="nota-ayuda">{errorNota}</FieldError>
          ) : (
            <FieldDescription id="nota-ayuda">
              Hasta {LARGO_MAXIMO_NOTA} caracteres.
            </FieldDescription>
          )}
        </Field>

        {error && (
          <MensajeError titulo="No se registró la entrada" mensaje={error} />
        )}
        {exito && (
          <Alert
            role="status"
            className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
          >
            <CircleCheckIcon aria-hidden="true" />
            <AlertDescription className="text-current">
              {exito}
            </AlertDescription>
          </Alert>
        )}

        {/* Deshabilitado mientras se envía: evita el doble clic (I1 de ADR-0003). */}
        <Button type="submit" disabled={enviando} className="w-full">
          {enviando ? "Registrando…" : "Registrar entrada"}
        </Button>
      </FieldGroup>
    </form>
  );
}
