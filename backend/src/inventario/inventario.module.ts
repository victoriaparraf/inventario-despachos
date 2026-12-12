import { Module } from '@nestjs/common';
import { RegistrarEntradaService } from './aplicacion/servicios/comandos/registrar-entrada.service';
import { BuscarProductosService } from './aplicacion/servicios/consultas/buscar-productos.service';
import { ListarMovimientosService } from './aplicacion/servicios/consultas/listar-movimientos.service';
import { ObtenerProductoService } from './aplicacion/servicios/consultas/obtener-producto.service';
import { EXISTENCIA_REPOSITORIO } from './dominio/repositorio/existencia-repositorio.interface';
import { MOVIMIENTO_REPOSITORIO } from './dominio/repositorio/movimiento-repositorio.interface';
import { PRODUCTO_REPOSITORIO } from './dominio/repositorio/producto-repositorio.interface';
import { ProductosController } from './infraestructura/controlador/productos.controller';
import { ExistenciaRepositorio } from './infraestructura/repositorio/existencia.repositorio';
import { MovimientoRepositorio } from './infraestructura/repositorio/movimiento.repositorio';
import { ProductoRepositorio } from './infraestructura/repositorio/producto.repositorio';

// Cada interfaz del dominio se conecta con su implementación TypeORM.
const repositorios = [
  { provide: PRODUCTO_REPOSITORIO, useClass: ProductoRepositorio },
  { provide: EXISTENCIA_REPOSITORIO, useClass: ExistenciaRepositorio },
  { provide: MOVIMIENTO_REPOSITORIO, useClass: MovimientoRepositorio },
];

@Module({
  controllers: [ProductosController],
  providers: [
    BuscarProductosService,
    ObtenerProductoService,
    ListarMovimientosService,
    RegistrarEntradaService,
    ...repositorios,
  ],
  // Solicitudes los usa para comprobar productos y para reservar, liberar y despachar existencias.
  exports: [
    PRODUCTO_REPOSITORIO,
    EXISTENCIA_REPOSITORIO,
    MOVIMIENTO_REPOSITORIO,
  ],
})
export class InventarioModule {}
