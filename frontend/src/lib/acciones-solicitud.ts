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

/**
 * Texto del botón de cada acción y, si no se puede deshacer, lo que pregunta el
 * diálogo de confirmación antes de ejecutarla.
 */
export const TEXTO_ACCION: Record<
  AccionSolicitud,
  {
    boton: string;
    enCurso: string;
    peligrosa: boolean;
    confirmacion: { titulo: string; descripcion: string } | null;
  }
> = {
  confirmar: {
    boton: "Confirmar y reservar",
    enCurso: "Confirmando…",
    peligrosa: false,
    confirmacion: null, // se puede cancelar después, no hace falta preguntar
  },
  cancelar: {
    boton: "Cancelar solicitud",
    enCurso: "Cancelando…",
    peligrosa: true,
    confirmacion: {
      titulo: "¿Cancelar la solicitud?",
      descripcion:
        "Si estaba confirmada, se libera la mercancía reservada. Esta acción no se puede deshacer.",
    },
  },
  despachar: {
    boton: "Marcar como despachada",
    enCurso: "Despachando…",
    peligrosa: false,
    confirmacion: {
      titulo: "¿Despachar la solicitud?",
      descripcion:
        "Se descuenta del inventario físico lo reservado. Esta acción no se puede deshacer.",
    },
  },
};
