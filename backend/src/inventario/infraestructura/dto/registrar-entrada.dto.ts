import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

/** Cuerpo de POST /productos/:id/entradas. */
export class RegistrarEntradaDto {
  /**
   * Unidades que llegan. Entero mayor que 0 (D-07).
   * @example 50
   */
  @IsInt({ message: 'cantidad debe ser un número entero' })
  @IsPositive({ message: 'cantidad debe ser mayor que 0' })
  cantidad: number;

  /**
   * Referencia libre, por ejemplo el número de guía del proveedor.
   * @example Guía 4587
   */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  nota?: string;
}
