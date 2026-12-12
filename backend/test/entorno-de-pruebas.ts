import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Apunta las pruebas e2e a una base propia: <POSTGRES_DB>_pruebas (por ejemplo,
 * inventario_pruebas), en el mismo contenedor de PostgreSQL.
 * Así las pruebas nunca tocan los datos de desarrollo, y la base de desarrollo
 * no altera los resultados de las pruebas.
 *
 * Jest lo ejecuta antes de cada archivo de pruebas (setupFiles en jest-e2e.json).
 * NestJS no reemplaza las variables que ya existen en process.env, así que
 * este valor gana sobre el POSTGRES_DB del .env.
 */
const archivoEnv = resolve(__dirname, '../../.env');
if (existsSync(archivoEnv)) {
  process.loadEnvFile(archivoEnv);
}

const SUFIJO = '_pruebas';
const base = process.env.POSTGRES_DB ?? 'inventario';
if (!base.endsWith(SUFIJO)) {
  process.env.POSTGRES_DB = `${base}${SUFIJO}`;
}
