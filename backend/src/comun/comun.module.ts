import { Global, Module } from '@nestjs/common';
import { Transacciones } from './infraestructura/database/transacciones';

/** Piezas compartidas por todos los módulos. Es global: no hace falta importarlo en cada uno. */
@Global()
@Module({
  providers: [Transacciones],
  exports: [Transacciones],
})
export class ComunModule {}
