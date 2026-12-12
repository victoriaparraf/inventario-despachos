import { DataSource } from 'typeorm';
import { validarEntorno } from '../src/comun/infraestructura/config/entorno';
import { opcionesBaseDeDatos } from '../src/comun/infraestructura/database/opciones-base-de-datos';
import './entorno-de-pruebas';

/**
 * Se ejecuta UNA vez antes de todas las pruebas e2e (globalSetup en jest-e2e.json).
 * Borra la base de pruebas, la crea vacía y le aplica las migraciones:
 * cada corrida empieza desde cero, con el mismo esquema que producción.
 */
export default async function prepararBaseDePruebas(): Promise<void> {
  const entorno = validarEntorno(process.env);
  const nombre = entorno.POSTGRES_DB;

  // CREATE/DROP DATABASE no se pueden hacer conectado a la misma base:
  // se usa la base de mantenimiento "postgres", que siempre existe.
  const mantenimiento = new DataSource({
    ...opcionesBaseDeDatos({ ...entorno, POSTGRES_DB: 'postgres' }),
    entities: [],
    migrations: [],
  });
  await mantenimiento.initialize();
  // WITH (FORCE) corta conexiones que hayan quedado abiertas de una corrida anterior.
  await mantenimiento.query(`DROP DATABASE IF EXISTS "${nombre}" WITH (FORCE)`);
  await mantenimiento.query(`CREATE DATABASE "${nombre}"`);
  await mantenimiento.destroy();

  const pruebas = new DataSource(opcionesBaseDeDatos(entorno));
  await pruebas.initialize();
  await pruebas.runMigrations();
  await pruebas.destroy();
}
