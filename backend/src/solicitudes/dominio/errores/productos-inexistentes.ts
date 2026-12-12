import { ErrorDeDominio } from '../../../comun/dominio/errores/error-de-dominio';

/** Un renglón apunta a un producto que no existe. Es un dato de entrada inválido: 400. */
export class ProductosInexistentes extends ErrorDeDominio {
  readonly categoria = 'VALIDACION';
  readonly codigo = 'PRODUCTOS_INEXISTENTES';

  constructor(productoIds: string[]) {
    super('Algunos productos de la solicitud no existen.', { productoIds });
  }
}
