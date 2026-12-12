import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { validarEntorno } from '../config/entorno';
import { opcionesBaseDeDatos } from './opciones-base-de-datos';

// Punto de entrada de la CLI de TypeORM (migraciones). La CLI no pasa por NestJS,
// así que carga por su cuenta el .env de la raíz del repositorio, si existe.
// Las variables ya definidas en el entorno tienen prioridad sobre el archivo.
const archivoEnv = resolve(__dirname, '../../../../../.env');
if (existsSync(archivoEnv)) {
  process.loadEnvFile(archivoEnv);
}

export default new DataSource(opcionesBaseDeDatos(validarEntorno(process.env)));
