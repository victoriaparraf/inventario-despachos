import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/comun/infraestructura/config/configurar-app';

/**
 * Borradores de solicitud contra el PostgreSQL real.
 * Crea sus propios productos y borra todo lo que creó al terminar.
 */
describe('Solicitudes: borradores y consultas (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const sufijo = Date.now().toString(36);
  const productos: string[] = [];
  const solicitudesCreadas: string[] = [];

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    dataSource = app.get(DataSource);

    for (const n of [1, 2]) {
      const [{ id }] = (await dataSource.query(
        `INSERT INTO producto (codigo, nombre) VALUES ($1, $2) RETURNING id`,
        [`E2E-S${n}-${sufijo}`, `Producto ${n} de prueba e2e`],
      )) as Array<{ id: string }>;
      await dataSource.query(
        `INSERT INTO existencia (producto_id, fisico) VALUES ($1, 10)`,
        [id],
      );
      productos.push(id);
    }
  });

  afterAll(async () => {
    if (solicitudesCreadas.length > 0) {
      await dataSource.query(
        `DELETE FROM historial_estado_solicitud WHERE solicitud_id = ANY($1)`,
        [solicitudesCreadas],
      );
      await dataSource.query(
        `DELETE FROM solicitud_despacho WHERE id = ANY($1)`,
        [solicitudesCreadas],
      );
    }
    await dataSource.query(
      `DELETE FROM existencia WHERE producto_id = ANY($1)`,
      [productos],
    );
    await dataSource.query(`DELETE FROM producto WHERE id = ANY($1)`, [
      productos,
    ]);
    await app.close();
  });

  const servidor = () => request(app.getHttpServer());
  const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';

  async function crearBorrador(detalles: unknown[] = []) {
    const respuesta = await servidor()
      .post('/api/v1/solicitudes')
      .send({ solicitante: 'Tienda e2e', detalles })
      .expect(201);
    solicitudesCreadas.push(respuesta.body.id);
    return respuesta.body;
  }

  describe('POST /solicitudes (CU-04)', () => {
    it('crea un borrador con código, renglones e historial, sin tocar el inventario (RN-02)', async () => {
      const solicitud = await crearBorrador([
        { productoId: productos[0], cantidad: 4 },
      ]);

      expect(solicitud).toMatchObject({
        estado: 'BORRADOR',
        solicitante: 'Tienda e2e',
        observaciones: null,
        detalles: [{ productoId: productos[0], cantidad: 4 }],
        historial: [{ estadoAnterior: null, estadoNuevo: 'BORRADOR' }],
      });
      expect(solicitud.codigo).toMatch(/^SOL-\d{6}$/);

      const producto = await servidor()
        .get(`/api/v1/productos/${productos[0]}`)
        .expect(200);
      expect(producto.body.reservado).toBe(0);
    });

    it('asigna códigos distintos aunque se creen a la vez', async () => {
      const [a, b] = await Promise.all([crearBorrador(), crearBorrador()]);
      expect(a.codigo).not.toBe(b.codigo);
    });

    it('responde 400 si un producto se repite (D-12)', async () => {
      const respuesta = await servidor()
        .post('/api/v1/solicitudes')
        .send({
          solicitante: 'Tienda e2e',
          detalles: [
            { productoId: productos[0], cantidad: 1 },
            { productoId: productos[0], cantidad: 2 },
          ],
        })
        .expect(400);
      expect(respuesta.body.codigo).toBe('DETALLES_INVALIDOS');
    });

    it('responde 400 si un producto no existe', async () => {
      const respuesta = await servidor()
        .post('/api/v1/solicitudes')
        .send({
          solicitante: 'Tienda e2e',
          detalles: [{ productoId: ID_INEXISTENTE, cantidad: 1 }],
        })
        .expect(400);
      expect(respuesta.body.codigo).toBe('PRODUCTOS_INEXISTENTES');
    });

    it.each([
      ['sin solicitante', { detalles: [] }],
      ['con solicitante vacío', { solicitante: '   ' }],
      [
        'con cantidad 0',
        {
          solicitante: 'x',
          detalles: [{ productoId: ID_INEXISTENTE, cantidad: 0 }],
        },
      ],
      [
        'con productoId que no es UUID',
        { solicitante: 'x', detalles: [{ productoId: 'abc', cantidad: 1 }] },
      ],
    ])('responde 400 %s', async (_caso, cuerpo) => {
      await servidor().post('/api/v1/solicitudes').send(cuerpo).expect(400);
    });
  });

  describe('PUT /solicitudes/:id/detalles (CU-04)', () => {
    it('reemplaza los renglones de un borrador', async () => {
      const solicitud = await crearBorrador([
        { productoId: productos[0], cantidad: 1 },
      ]);

      const respuesta = await servidor()
        .put(`/api/v1/solicitudes/${solicitud.id}/detalles`)
        .send({
          detalles: [
            { productoId: productos[0], cantidad: 2 },
            { productoId: productos[1], cantidad: 3 },
          ],
        })
        .expect(200);

      expect(
        respuesta.body.detalles.map((d: { cantidad: number }) => d.cantidad),
      ).toEqual([2, 3]);
    });

    it('responde 409 si la solicitud ya no es un borrador (D-01)', async () => {
      const solicitud = await crearBorrador();
      // Todavía no existe el endpoint de confirmar: se cambia el estado directo en la base.
      await dataSource.query(
        `UPDATE solicitud_despacho SET estado = 'CONFIRMADA' WHERE id = $1`,
        [solicitud.id],
      );

      const respuesta = await servidor()
        .put(`/api/v1/solicitudes/${solicitud.id}/detalles`)
        .send({ detalles: [{ productoId: productos[0], cantidad: 1 }] })
        .expect(409);
      expect(respuesta.body).toMatchObject({
        codigo: 'SOLICITUD_NO_EDITABLE',
        detalles: { estadoActual: 'CONFIRMADA' },
      });
    });

    it('responde 404 si la solicitud no existe', () => {
      return servidor()
        .put(`/api/v1/solicitudes/${ID_INEXISTENTE}/detalles`)
        .send({ detalles: [] })
        .expect(404);
    });
  });

  describe('GET /solicitudes (CU-08)', () => {
    it('filtra por estado', async () => {
      const solicitud = await crearBorrador();
      const respuesta = await servidor()
        .get('/api/v1/solicitudes')
        .query({ estado: 'BORRADOR' })
        .expect(200);

      const estados = new Set(
        respuesta.body.map((s: { estado: string }) => s.estado),
      );
      expect([...estados]).toEqual(['BORRADOR']);
      expect(respuesta.body.map((s: { id: string }) => s.id)).toContain(
        solicitud.id,
      );
    });

    it('responde 400 con un estado que no existe', () => {
      return servidor()
        .get('/api/v1/solicitudes')
        .query({ estado: 'PERDIDA' })
        .expect(400);
    });

    it('GET /solicitudes/:id responde 404 si no existe', () => {
      return servidor()
        .get(`/api/v1/solicitudes/${ID_INEXISTENTE}`)
        .expect(404);
    });
  });
});
