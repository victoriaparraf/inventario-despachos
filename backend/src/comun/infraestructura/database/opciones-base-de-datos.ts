import { extname } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import type { Entorno } from '../config/entorno';

// '.ts' al ejecutar con ts-node (CLI de TypeORM, Jest) y '.js' al ejecutar lo compilado en dist/.
// Así los patrones no recogen los .d.ts que genera el compilador.
const EXTENSION = extname(__filename);

/**
 * Única definición de la conexión. La usan la aplicación NestJS (app.module.ts)
 * y la CLI de TypeORM (data-source.ts), para que las dos vean exactamente la misma base.
 */
export function opcionesBaseDeDatos(
  entorno: Pick<
    Entorno,
    | 'DB_HOST'
    | 'DB_PORT'
    | 'POSTGRES_USER'
    | 'POSTGRES_PASSWORD'
    | 'POSTGRES_DB'
  >,
): DataSourceOptions {
  return {
    type: 'postgres',
    // gen_random_uuid() viene incluida en PostgreSQL 13+; no hace falta la extensión uuid-ossp.
    uuidExtension: 'pgcrypto',
    host: entorno.DB_HOST,
    port: entorno.DB_PORT,
    username: entorno.POSTGRES_USER,
    password: entorno.POSTGRES_PASSWORD,
    database: entorno.POSTGRES_DB,
    // Busca las entidades en todos los módulos: <modulo>/infraestructura/typeorm/*.entity.ts
    entities: [`${__dirname}/../../../**/*.entity${EXTENSION}`],
    migrations: [`${__dirname}/migrations/*${EXTENSION}`],
    // El esquema solo cambia con migraciones versionadas (ADR-0002).
    // synchronize podría alterar o borrar columnas al arrancar.
    synchronize: false,
    migrationsRun: false,
  };
}
