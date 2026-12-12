import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/comun/infraestructura/config/configurar-app';

/**
 * Endpoints de inventario contra el PostgreSQL real.
 * Crea su propio producto de prueba y lo borra al final para no ensuciar los datos del seed.
 */
describe('Inventario: /api/v1/productos (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let productoId: string;
  const sufijo = Date.now().toString(36);
  const codigo = `E2E-${sufijo}`;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();

    dataSource = app.get(DataSource);
    const [{ id }] = (await dataSource.query(
      `INSERT INTO producto (codigo, nombre) VALUES ($1, 'Galletas de prueba e2e') RETURNING id`,
      [codigo],
    )) as Array<{ id: string }>;
    productoId = id;
    await dataSource.query(
      `INSERT INTO existencia (producto_id, fisico, reservado) VALUES ($1, 10, 3)`,
      [productoId],
    );
  });

  afterAll(async () => {
    await dataSource.query(
      `DELETE FROM movimiento_inventario WHERE producto_id = $1`,
      [productoId],
    );
    await dataSource.query(`DELETE FROM existencia WHERE producto_id = $1`, [
      productoId,
    ]);
    await dataSource.query(`DELETE FROM producto WHERE id = $1`, [productoId]);
    await app.close();
  });

  const servidor = () => request(app.getHttpServer());
  const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';

  describe('GET /productos (CU-01)', () => {
    it('busca por parte del código sin distinguir mayúsculas', async () => {
      const respuesta = await servidor()
        .get('/api/v1/productos')
        .query({ busqueda: codigo.toLowerCase() })
        .expect(200);

      expect(respuesta.body).toEqual([
        {
          id: productoId,
          codigo,
          nombre: 'Galletas de prueba e2e',
          descripcion: null,
          fisico: 10,
          reservado: 3,
          disponible: 7,
        },
      ]);
    });

    it('busca por parte del nombre', async () => {
      const respuesta = await servidor()
        .get('/api/v1/productos')
        .query({ busqueda: 'GALLETAS DE PRUEBA' })
        .expect(200);
      expect(respuesta.body.map((p: { id: string }) => p.id)).toContain(
        productoId,
      );
    });

    it('trata % como texto y no como comodín', async () => {
      const respuesta = await servidor()
        .get('/api/v1/productos')
        .query({ busqueda: '%' })
        .expect(200);
      expect(respuesta.body).toEqual([]);
    });
  });

  describe('GET /productos/:id (CU-01)', () => {
    it('devuelve el producto con físico, reservado y disponible', async () => {
      const respuesta = await servidor()
        .get(`/api/v1/productos/${productoId}`)
        .expect(200);
      expect(respuesta.body).toMatchObject({ codigo, disponible: 7 });
    });

    it('responde 404 si no existe', () => {
      return servidor().get(`/api/v1/productos/${ID_INEXISTENTE}`).expect(404);
    });

    it('responde 400 si el id no es un UUID', () => {
      return servidor().get('/api/v1/productos/abc').expect(400);
    });
  });

  describe('POST /productos/:id/entradas (CU-02)', () => {
    const clave = `e2e-${sufijo}-1`;

    it('sube el físico, deja un movimiento ENTRADA y responde 201', async () => {
      const respuesta = await servidor()
        .post(`/api/v1/productos/${productoId}/entradas`)
        .set('Idempotency-Key', clave)
        .send({ cantidad: 5, nota: 'Guía 123' })
        .expect(201);

      expect(respuesta.body.producto).toMatchObject({
        fisico: 15,
        reservado: 3,
        disponible: 12,
      });
      expect(respuesta.body.movimiento).toMatchObject({
        tipo: 'ENTRADA',
        cantidad: 5,
        claveIdempotencia: clave,
        nota: 'Guía 123',
        solicitudId: null,
      });
    });

    it('con la misma clave devuelve la entrada original con 200 y el físico sube una sola vez (RN-10)', async () => {
      const respuesta = await servidor()
        .post(`/api/v1/productos/${productoId}/entradas`)
        .set('Idempotency-Key', clave)
        .send({ cantidad: 5, nota: 'Guía 123' })
        .expect(200);

      expect(respuesta.body.producto.fisico).toBe(15);
      const [{ total }] = (await dataSource.query(
        `SELECT count(*)::int AS total FROM movimiento_inventario WHERE producto_id = $1`,
        [productoId],
      )) as Array<{ total: number }>;
      expect(total).toBe(1);
    });

    it('con la misma clave enviada dos veces A LA VEZ registra una sola entrada', async () => {
      const claveDoble = `e2e-${sufijo}-doble`;
      const enviar = () =>
        servidor()
          .post(`/api/v1/productos/${productoId}/entradas`)
          .set('Idempotency-Key', claveDoble)
          .send({ cantidad: 2 });

      const estados = (await Promise.all([enviar(), enviar()]))
        .map((r) => r.status)
        .sort((a, b) => a - b);

      expect(estados).toEqual([200, 201]);
      const producto = await servidor()
        .get(`/api/v1/productos/${productoId}`)
        .expect(200);
      expect(producto.body.fisico).toBe(17);
    });

    it('responde 409 si la clave ya se usó en otro producto', async () => {
      const [{ id: otroId }] = (await dataSource.query(
        `INSERT INTO producto (codigo, nombre) VALUES ($1, 'Otro producto e2e') RETURNING id`,
        [`${codigo}-OTRO`],
      )) as Array<{ id: string }>;
      await dataSource.query(
        `INSERT INTO existencia (producto_id) VALUES ($1)`,
        [otroId],
      );

      const respuesta = await servidor()
        .post(`/api/v1/productos/${otroId}/entradas`)
        .set('Idempotency-Key', clave)
        .send({ cantidad: 1 })
        .expect(409);
      expect(respuesta.body.codigo).toBe('CLAVE_DE_IDEMPOTENCIA_EN_USO');
      await dataSource.query(`DELETE FROM existencia WHERE producto_id = $1`, [
        otroId,
      ]);
      await dataSource.query(`DELETE FROM producto WHERE id = $1`, [otroId]);
    });

    it('responde 400 sin la cabecera Idempotency-Key', async () => {
      const respuesta = await servidor()
        .post(`/api/v1/productos/${productoId}/entradas`)
        .send({ cantidad: 1 })
        .expect(400);
      expect(respuesta.body.detalles[0].campo).toBe('Idempotency-Key');
    });

    it.each([0, -3, 1.5, '5'])(
      'responde 400 con cantidad %p',
      async (cantidad) => {
        await servidor()
          .post(`/api/v1/productos/${productoId}/entradas`)
          .set('Idempotency-Key', `e2e-${sufijo}-invalida`)
          .send({ cantidad })
          .expect(400);
      },
    );

    it('responde 404 si el producto no existe', () => {
      return servidor()
        .post(`/api/v1/productos/${ID_INEXISTENTE}/entradas`)
        .set('Idempotency-Key', `e2e-${sufijo}-404`)
        .send({ cantidad: 1 })
        .expect(404);
    });
  });

  describe('GET /productos/:id/movimientos (CU-03)', () => {
    it('lista los movimientos del más reciente al más antiguo', async () => {
      const respuesta = await servidor()
        .get(`/api/v1/productos/${productoId}/movimientos`)
        .expect(200);

      expect(
        respuesta.body.map((m: { cantidad: number }) => m.cantidad),
      ).toEqual([2, 5]);
      expect(respuesta.body[0]).toMatchObject({ tipo: 'ENTRADA' });
    });

    it('responde 404 si el producto no existe', () => {
      return servidor()
        .get(`/api/v1/productos/${ID_INEXISTENTE}/movimientos`)
        .expect(404);
    });
  });
});
