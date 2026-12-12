/** Lo que necesita el servicio para registrar una entrada de mercancía (CU-02). */
export class RegistrarEntradaDatos {
  productoId: string;
  cantidad: number;
  nota: string | null;
  /** Viene de la cabecera Idempotency-Key; evita registrar dos veces la misma entrada (RN-10). */
  claveIdempotencia: string;
}
