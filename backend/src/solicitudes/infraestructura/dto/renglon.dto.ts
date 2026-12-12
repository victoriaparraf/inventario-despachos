import { IsInt, IsPositive, IsUUID } from 'class-validator';

/** Un renglón en el cuerpo de una petición: producto y cantidad. */
export class RenglonDto {
  @IsUUID('all', { message: 'productoId debe ser un UUID' })
  productoId: string;

  /**
   * Unidades pedidas. Entero mayor que 0 (D-07).
   * @example 5
   */
  @IsInt({ message: 'cantidad debe ser un número entero' })
  @IsPositive({ message: 'cantidad debe ser mayor que 0' })
  cantidad: number;
}
