import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Entorno,
  validarEntorno,
} from './comun/infraestructura/config/entorno';
import { opcionesBaseDeDatos } from './comun/infraestructura/database/opciones-base-de-datos';
import { ComunModule } from './comun/comun.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { InventarioModule } from './inventario/inventario.module';
import { SaludModule } from './salud/salud.module';
import { SolicitudesModule } from './solicitudes/solicitudes.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Se ejecuta desde backend/: primero un .env propio (opcional) y luego el de la raíz.
      // En Docker no hay archivo y las variables llegan directamente del contenedor.
      envFilePath: ['.env', '../.env'],
      validate: validarEntorno,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Entorno, true>) =>
        opcionesBaseDeDatos({
          DB_HOST: config.get('DB_HOST', { infer: true }),
          DB_PORT: config.get('DB_PORT', { infer: true }),
          POSTGRES_USER: config.get('POSTGRES_USER', { infer: true }),
          POSTGRES_PASSWORD: config.get('POSTGRES_PASSWORD', { infer: true }),
          POSTGRES_DB: config.get('POSTGRES_DB', { infer: true }),
        }),
    }),
    ComunModule,
    SaludModule,
    InventarioModule,
    SolicitudesModule,
    DashboardModule,
  ],
})
export class AppModule {}
