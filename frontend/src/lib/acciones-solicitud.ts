import type { AccionSolicitud } from "./api";
import type { EstadoSolicitud } from "./tipos";

/**
 * Qué botones mostrar en cada estado. Es un REFLEJO de la tabla de transiciones
 * del backend (entidad Solicitud, DD-02), solo para la interfaz: si el frontend se
 * equivocara, la API igual respondería 409. La regla de verdad vive en el backend.
 */
export const ACCIONES_POR_ESTADO: Record<EstadoSolicitud, AccionSolicitud[]> = {
  BORRADOR: ["confirmar", "cancelar"],
  CONFIRMADA: ["despachar", "cancelar"],
  CANCELADA: [],
  DESPACHADA: [],
};

/** Texto del botón y pregunta de confirmación de cada acción. */
export const TEXTO_ACCION: Record<
  AccionSolicitud,
  { boton: string; enCurso: string; pregunta: string | null }
> = {
  confirmar: {
    boton: "Confirmar y reservar",
    enCurso: "Confirmando…",
    pregunta: null, // se puede cancelar después, no hace falta preguntar
  },
  cancelar: {
    boton: "Cancelar solicitud",
    enCurso: "Cancelando…",
    pregunta:
      "¿Cancelar la solicitud? Si estaba confirmada se libera lo reservado. No se puede deshacer.",
  },
  despachar: {
    boton: "Marcar como despachada",
    enCurso: "Despachando…",
    pregunta:
      "¿Despachar la solicitud? Se descuenta el inventario físico. No se puede deshacer.",
  },
};
