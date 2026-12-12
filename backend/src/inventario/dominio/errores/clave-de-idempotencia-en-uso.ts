import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/**
 * La clave de idempotencia ya se usó para una entrada de OTRO producto.
 * Repetir la clave en el mismo producto no es error: devuelve la entrada original (RN-10).
 */
export class ClaveDeIdempotenciaEnUso extends ErrorDeDominio {
  readonly categoria = 'CONFLICTO';
  readonly codigo = 'CLAVE_DE_IDEMPOTENCIA_EN_USO';

  constructor(clave: string) {
    super(`La clave de idempotencia "${clave}" ya se usó en otro producto.`);
  }
}
