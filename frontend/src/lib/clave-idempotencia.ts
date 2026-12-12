/**
 * Genera una clave única para la cabecera Idempotency-Key (D-17).
 *
 * crypto.randomUUID() solo existe en "contextos seguros" (https o localhost).
 * Si la app se abre por http con una IP, se arma el UUID con getRandomValues,
 * que sí está disponible siempre.
 */
export function generarClaveIdempotencia(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // versión 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variante RFC 4122
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}
