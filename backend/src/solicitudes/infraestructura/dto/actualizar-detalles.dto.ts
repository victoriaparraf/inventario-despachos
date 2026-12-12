import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { RenglonDto } from './renglon.dto';

/** Cuerpo de PUT /solicitudes/:id/detalles: la lista completa de renglones que reemplaza a la actual. */
export class ActualizarDetallesDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => RenglonDto)
  detalles: RenglonDto[];
}
