import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Query de GET /productos. */
export class BuscarProductosDto {
  /**
   * Parte del código o del nombre; sin distinguir mayúsculas.
   * @example arroz
   */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  busqueda?: string;
}
