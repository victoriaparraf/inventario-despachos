/**
 * Validaciones de formularios. Solo dan aviso inmediato y evitan viajes inútiles:
 * la validación que manda es la del backend (ADR-0001).
 * Cada una devuelve el mensaje de error, o null si el valor sirve.
 */

/** Cantidades: número entero mayor que 0 (D-07). Recibe el texto tal como se escribió. */
export function validarCantidad(texto: string): string | null {
  if (texto.trim() === "") return "Escribe una cantidad.";
  const numero = Number(texto);
  if (!Number.isInteger(numero) || numero <= 0) {
    return "La cantidad debe ser un número entero mayor que 0.";
  }
  return null;
}

/** Texto opcional con un largo máximo. */
export function validarLargo(texto: string, maximo: number): string | null {
  return texto.length > maximo
    ? `Máximo ${maximo} caracteres (llevas ${texto.length}).`
    : null;
}
