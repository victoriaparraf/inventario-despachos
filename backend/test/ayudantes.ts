import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/comun/infraestructura/config/configurar-app';

/** Ayudantes compartidos por las pruebas e2e de solicitudes. */

/** Levanta la app completa, configurada igual que en main.ts. */
export async function crearAppDePrueba(): Promise<{
  app: INestApplication<App>;
  dataSource: DataSource;
}> {
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = modulo.createNestApplication<INestApplication<App>>();
  configurarApp(app);
  await app.init();
  return { app, dataSource: app.get(DataSource) };
}

/** Inserta un producto de prueba con su existencia. Devuelve su id. */
export async function crearProducto(
  dataSource: DataSource,
  codigo: string,
  fisico: number,
): Promise<string> {
  const [{ id }] = (await dataSource.query(
    `INSERT INTO producto (codigo, nombre) VALUES ($1, $2) RETURNING id`,
    [codigo, `Producto de prueba ${codigo}`],
  )) as Array<{ id: string }>;
  await dataSource.query(
    `INSERT INTO existencia (producto_id, fisico) VALUES ($1, $2)`,
    [id, fisico],
  );
  return id;
}

/** Lee físico y reservado de un producto directo de la base. */
export async function leerExistencia(
  dataSource: DataSource,
  productoId: string,
): Promise<{ fisico: number; reservado: number }> {
  const [fila] = (await dataSource.query(
    `SELECT fisico, reservado FROM existencia WHERE producto_id = $1`,
    [productoId],
  )) as Array<{ fisico: number; reservado: number }>;
  return fila;
}

/** Cuenta los movimientos de un tipo que dejó una solicitud. */
export async function contarMovimientos(
  dataSource: DataSource,
  solicitudId: string,
  tipo: string,
): Promise<number> {
  const [{ total }] = (await dataSource.query(
    `SELECT count(*)::int AS total FROM movimiento_inventario WHERE solicitud_id = $1 AND tipo = $2`,
    [solicitudId, tipo],
  )) as Array<{ total: number }>;
  return total;
}

/** Borra todo lo que crearon las pruebas, en el orden que piden las llaves foráneas. */
export async function limpiar(
  dataSource: DataSource,
  productos: string[],
): Promise<void> {
  const solicitudes = `SELECT DISTINCT solicitud_id FROM detalle_solicitud WHERE producto_id = ANY($1)`;
  await dataSource.query(
    `DELETE FROM movimiento_inventario WHERE producto_id = ANY($1)`,
    [productos],
  );
  await dataSource.query(
    `DELETE FROM historial_estado_solicitud WHERE solicitud_id IN (${solicitudes})`,
    [productos],
  );
  // Los renglones se borran en cascada con su solicitud.
  await dataSource.query(
    `DELETE FROM solicitud_despacho WHERE id IN (${solicitudes})`,
    [productos],
  );
  await dataSource.query(`DELETE FROM existencia WHERE producto_id = ANY($1)`, [
    productos,
  ]);
  await dataSource.query(`DELETE FROM producto WHERE id = ANY($1)`, [
    productos,
  ]);
}
