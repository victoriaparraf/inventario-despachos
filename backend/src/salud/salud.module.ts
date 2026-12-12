import { Module } from '@nestjs/common';
import { SaludController } from './infraestructura/controlador/salud.controller';

@Module({
  controllers: [SaludController],
})
export class SaludModule {}
