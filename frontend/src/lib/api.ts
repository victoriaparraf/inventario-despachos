import type { Dashboard, RespuestaError } from "./tipos";

/**
 * ÚNICO lugar del frontend que habla con la API (ADR-0001).
 * Las pantallas llaman a `api.algo()` y nunca a fetch directamente: si cambia una
 * ruta del backend, se cambia solo aquí.
 */

// Las variables NEXT_PUBLIC_* se incrustan en el código que llega al navegador.
const URL_API =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

/** Error de la API ya leído: lo muestran las pantallas. */
export class ErrorDeApi extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string,
    mensaje: string,
    readonly detalles?: unknown,
  ) {
    super(mensaje);
  }
}

/**
 * Hace la petición y devuelve el JSON ya tipado.
 * Si la API responde un error (400, 404, 409…), lanza ErrorDeApi con su mensaje.
 */
async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_API}${ruta}`, {
      ...opciones,
      headers: {
        // Solo se declara JSON cuando se envía un cuerpo.
        ...(opciones.body ? { "Content-Type": "application/json" } : {}),
        ...opciones.headers,
      },
    });
  } catch {
    // fetch solo falla así cuando no hay respuesta: API apagada, red caída o CORS.
    throw new ErrorDeApi(
      0,
      "SIN_CONEXION",
      "No se pudo conectar con la API. Revisa que el backend esté levantado.",
    );
  }

  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const error = cuerpo as Partial<RespuestaError> | null;
    throw new ErrorDeApi(
      respuesta.status,
      error?.codigo ?? "ERROR",
      error?.mensaje ?? `La API respondió ${respuesta.status}.`,
      error?.detalles,
    );
  }
  return cuerpo as T;
}

export const api = {
  obtenerDashboard: () => pedir<Dashboard>("/dashboard"),
};
