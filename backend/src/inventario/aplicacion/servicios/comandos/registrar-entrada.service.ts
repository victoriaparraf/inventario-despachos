import { Inject, Injectable } from '@nestjs/common';
import { NoEncontrado } from '../../../../comun/dominio/errores/error-de-dominio';
import { Transacciones } from '../../../../comun/infraestructura/database/transacciones';
import { ClaveDeIdempotenciaEnUso } from '../../../dominio/errores/clave-de-idempotencia-en-uso';
import {
  EXISTENCIA_REPOSITORIO,
  type IExistenciaRepositorio,
} from '../../../dominio/repositorio/existencia-repositorio.interface';
import {
  type IMovimientoRepositorio,
  MOVIMIENTO_REPOSITORIO,
  MovimientoInventario,
} from '../../../dominio/repositorio/movimiento-repositorio.interface';
import {
  type IProductoRepositorio,
  PRODUCTO_REPOSITORIO,
} from '../../../dominio/repositorio/producto-repositorio.interface';
import { RegistrarEntradaDatos } from '../../dto/entrada/registrar-entrada-datos.dto';
import { EntradaRegistradaRespuesta } from '../../dto/respuesta/entrada-registrada-respuesta.dto';
import { MovimientoRespuesta } from '../../dto/respuesta/movimiento-respuesta.dto';
import { ProductoRespuesta } from '../../dto/respuesta/producto-respuesta.dto';

export interface ResultadoRegistrarEntrada {
  respuesta: EntradaRegistradaRespuesta;
  /** false si la clave ya existía y se devolvió la entrada original (RN-10). */
  esNueva: boolean;
}

/**
 * CU-02: registrar una entrada de mercancía.
 * Sube el físico y deja un movimiento ENTRADA, todo en una transacción (ADR-0002, ADR-0003).
 */
@Injectable()
export class RegistrarEntradaService {
  constructor(
    private readonly transacciones: Transacciones,
    @Inject(EXISTENCIA_REPOSITORIO)
    private readonly existencias: IExistenciaRepositorio,
    @Inject(MOVIMIENTO_REPOSITORIO)
    private readonly movimientos: IMovimientoRepositorio,
    @Inject(PRODUCTO_REPOSITORIO)
    private readonly productos: IProductoRepositorio,
  ) {}

  async execute(
    datos: RegistrarEntradaDatos,
  ): Promise<ResultadoRegistrarEntrada> {
    const { movimiento, esNueva } = await this.transacciones.ejecutar(
      async () => {
        // 1. Bloquear la existencia. Dos entradas del mismo producto quedan en fila:
        //    la segunda espera aquí hasta que la primera termine.
        const existencia = await this.existencias.obtenerParaActualizar(
          datos.productoId,
        );
        if (!existencia) {
          throw new NoEncontrado('el producto', datos.productoId);
        }

        // 2. ¿Esta clave ya se registró? Se revisa DESPUÉS de bloquear para que un reintento
        //    que llega a la vez que el original vea la entrada ya guardada.
        const previa = await this.movimientos.buscarEntradaPorClave(
          datos.claveIdempotencia,
        );
        if (previa) {
          if (previa.productoId !== datos.productoId) {
            throw new ClaveDeIdempotenciaEnUso(datos.claveIdempotencia);
          }
          return { movimiento: previa, esNueva: false };
        }

        // 3. Aplicar la regla en el dominio y guardar saldo y movimiento juntos.
        existencia.recibir(datos.cantidad);
        await this.existencias.guardar(existencia);
        const nuevo: MovimientoInventario = await this.movimientos.registrar({
          productoId: datos.productoId,
          tipo: 'ENTRADA',
          cantidad: datos.cantidad,
          solicitudId: null,
          claveIdempotencia: datos.claveIdempotencia,
          nota: datos.nota,
        });
        return { movimiento: nuevo, esNueva: true };
      },
    );

    const producto = await this.productos.obtener(datos.productoId);
    if (!producto) {
      throw new NoEncontrado('el producto', datos.productoId);
    }
    return {
      respuesta: {
        movimiento: MovimientoRespuesta.desde(movimiento),
        producto: ProductoRespuesta.desde(producto),
      },
      esNueva,
    };
  }
}
