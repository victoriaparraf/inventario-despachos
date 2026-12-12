import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { RenglonDto } from './renglon.dto';

/** Cuerpo de POST /solicitudes. */
export class CrearSolicitudDto {
  /**
   * Quién pide la mercancía (D-11).
   * @example Tienda Centro
   */
  @IsString()
  @Matches(/\S/, { message: 'solicitante no puede estar vacío' })
  @MaxLength(120)
  solicitante: string;

  /**
   * Destino o comentarios.
   * @example Entregar en la puerta trasera
   */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observaciones?: string;

  /** Renglones del borrador. Puede ir vacío y completarse después; para confirmar hace falta al menos uno. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => RenglonDto)
  detalles?: RenglonDto[];
}
