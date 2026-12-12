import type {
  Dashboard,
  EntradaRegistrada,
  Movimiento,
  EstadoSolicitud,
  Producto,
  RenglonNuevo,
  RespuestaError,
  SolicitudDetalle,
  SolicitudResumen,
} from "./tipos";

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
 * Hace la petición y devuelve el código HTTP y el JSON ya tipado.
 * Si la API responde un error (400, 404, 409…), lanza ErrorDeApi con su mensaje.
 */
async function enviar<T>(
  ruta: string,
  opciones: RequestInit = {},
): Promise<{ estado: number; cuerpo: T }> {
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
  return { estado: respuesta.status, cuerpo: cuerpo as T };
}

/** Igual que enviar, pero devuelve solo el JSON: es lo que se necesita casi siempre. */
async function pedir<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  return (await enviar<T>(ruta, opciones)).cuerpo;
}

export const api = {
  obtenerDashboard: () => pedir<Dashboard>("/dashboard"),

  /** Sin texto devuelve todos. URLSearchParams escapa el texto para ponerlo en la URL. */
  buscarProductos: (busqueda = "") => {
    const query = busqueda.trim()
      ? `?${new URLSearchParams({ busqueda: busqueda.trim() })}`
      : "";
    return pedir<Producto[]>(`/productos${query}`);
  },

  obtenerProducto: (id: string) => pedir<Producto>(`/productos/${id}`),

  listarMovimientos: (productoId: string) =>
    pedir<Movimiento[]>(`/productos/${productoId}/movimientos`),

  /**
   * Registra una entrada de mercancía (CU-02). `clave` va en la cabecera
   * Idempotency-Key: si la misma clave llega dos veces, la API no suma de nuevo
   * y responde 200 con la entrada original en vez de 201 (D-17).
   */
  registrarEntrada: async (
    productoId: string,
    datos: { cantidad: number; nota?: string },
    clave: string,
  ): Promise<EntradaRegistrada> => {
    const { estado, cuerpo } = await enviar<Omit<EntradaRegistrada, "esNueva">>(
      `/productos/${productoId}/entradas`,
      {
        method: "POST",
        body: JSON.stringify(datos),
        headers: { "Idempotency-Key": clave },
      },
    );
    return { ...cuerpo, esNueva: estado === 201 };
  },

  listarSolicitudes: (estado?: EstadoSolicitud) =>
    pedir<SolicitudResumen[]>(
      `/solicitudes${estado ? `?${new URLSearchParams({ estado })}` : ""}`,
    ),

  obtenerSolicitud: (id: string) =>
    pedir<SolicitudDetalle>(`/solicitudes/${id}`),

  /** Crea un borrador (CU-04). No toca el inventario. */
  crearSolicitud: (datos: {
    solicitante: string;
    observaciones?: string;
    detalles: RenglonNuevo[];
  }) =>
    pedir<SolicitudDetalle>("/solicitudes", {
      method: "POST",
      body: JSON.stringify(datos),
    }),

  /** Reemplaza todos los renglones de un borrador. */
  actualizarRenglones: (id: string, detalles: RenglonNuevo[]) =>
    pedir<SolicitudDetalle>(`/solicitudes/${id}/detalles`, {
      method: "PUT",
      body: JSON.stringify({ detalles }),
    }),

  /**
   * Confirmar, cancelar o despachar (CU-05, CU-06, CU-07). Si la acción no se
   * puede hacer en el estado actual, la API responde 409 y aquí se lanza ErrorDeApi.
   */
  cambiarEstado: (id: string, accion: AccionSolicitud) =>
    pedir<SolicitudDetalle>(`/solicitudes/${id}/${accion}`, { method: "POST" }),
};

export type AccionSolicitud = "confirmar" | "cancelar" | "despachar";
