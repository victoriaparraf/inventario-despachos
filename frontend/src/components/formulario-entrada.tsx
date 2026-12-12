"use client";

import { useState } from "react";
import { api, ErrorDeApi } from "@/lib/api";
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
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div>
        <label htmlFor="cantidad" className="block text-sm font-medium">
          Cantidad que llegó
        </label>
        <input
          id="cantidad"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          className={`mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm focus:outline-none ${
            errorCantidad
              ? "border-red-400 focus:border-red-500"
              : "border-slate-300 focus:border-slate-500"
          }`}
        />
        {errorCantidad && (
          <p className="mt-1 text-xs text-red-700">{errorCantidad}</p>
        )}
      </div>

      <div>
        <label htmlFor="nota" className="block text-sm font-medium">
          Nota <span className="font-normal text-slate-500">(opcional)</span>
        </label>
        <textarea
          id="nota"
          rows={2}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Proveedor, factura, comentario…"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        {errorNota && <p className="mt-1 text-xs text-red-700">{errorNota}</p>}
      </div>

      {error && (
        <p
          className="rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      {exito && (
        <p
          className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800"
          role="status"
        >
          {exito}
        </p>
      )}

      {/* Deshabilitado mientras se envía: evita el doble clic (I1 de ADR-0003). */}
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {enviando ? "Registrando…" : "Registrar entrada"}
      </button>
    </form>
  );
}
