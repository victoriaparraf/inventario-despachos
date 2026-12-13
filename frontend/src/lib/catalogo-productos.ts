import { api } from "./api";
import type { Producto } from "./tipos";

/**
 * Lista de productos compartida por las pantallas que la necesitan para elegir
 * (nueva solicitud y edición de un borrador).
 *
 * Antes, cada una llamaba a api.buscarProductos() al abrirse. Ahora piden la
 * lista aquí: la primera llamada va a la API y las siguientes, durante
 * VIGENCIA_MS, reutilizan la misma promesa (incluso si llegan a la vez, se hace
 * un solo pedido). Pasado ese tiempo, o tras una operación que cambia las
 * existencias, se vuelve a pedir para no mostrar un "disponible" viejo.
 */
const VIGENCIA_MS = 30_000;

let cache: { promesa: Promise<Producto[]>; pedidoEn: number } | null = null;

export function obtenerCatalogo(): Promise<Producto[]> {
  if (!cache || Date.now() - cache.pedidoEn > VIGENCIA_MS) {
    const promesa = api.buscarProductos();
    cache = { promesa, pedidoEn: Date.now() };
    // Si falla, no se guarda: el siguiente intento vuelve a pedir.
    promesa.catch(() => {
      if (cache?.promesa === promesa) cache = null;
    });
  }
  return cache.promesa;
}

/** Descarta la lista guardada; se llama después de cambiar existencias. */
export function invalidarCatalogo() {
  cache = null;
}
