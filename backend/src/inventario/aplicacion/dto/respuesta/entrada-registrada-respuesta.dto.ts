import { MovimientoRespuesta } from './movimiento-respuesta.dto';
import { ProductoRespuesta } from './producto-respuesta.dto';

/** Resultado de registrar una entrada: el movimiento y cómo quedó el producto. */
export class EntradaRegistradaRespuesta {
  movimiento: MovimientoRespuesta;
  producto: ProductoRespuesta;
}
