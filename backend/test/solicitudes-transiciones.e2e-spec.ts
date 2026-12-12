import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import {
  contarMovimientos,
  crearAppDePrueba,
  crearProducto,
  leerExistencia,
  limpiar,
} from './ayudantes';

/**
 * Confirmar, cancelar y despachar contra el PostgreSQL real.
 * Cubre las pruebas obligatorias de la sección 9 (criterios de CU-05, CU-06 y CU-07).
 * Cada prueba crea sus propios productos; al final se borra todo.
 */
describe('Solicitudes: confirmar, cancelar y despachar (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const sufijo = Date.now().toString(36);
  const productos: string[] = [];
  let contador = 0;

  beforeAll(async () => {
    ({ app, dataSource } = await crearAppDePrueba());
  });

  afterAll(async () => {
    await limpiar(dataSource, productos);
    await app.close();
  });

  const servidor = () => request(app.getHttpServer());

  async function producto(fisico: number): Promise<string> {
    contador += 1;
    const id = await crearProducto(
      dataSource,
      `E2E-T${contador}-${sufijo}`,
      fisico,
    );
    productos.push(id);
    return id;
  }

  async function borrador(
    detalles: Array<{ productoId: string; cantidad: number }>,
  ): Promise<string> {
    const respuesta = await servidor()
      .post('/api/v1/solicitudes')
      .send({ solicitante: 'Tienda e2e', detalles })
      .expect(201);
    return respuesta.body.id;
  }

  const accion = (id: string, nombre: 'confirmar' | 'cancelar' | 'despachar') =>
    servidor().post(`/api/v1/solicitudes/${id}/${nombre}`);

  describe('confirmar (CU-05)', () => {
    it('[obligatoria] con disponible suficiente reserva cada renglón y deja un movimiento RESERVA por renglón', async () => {
      const p1 = await producto(10);
      const p2 = await producto(5);
      const id = await borrador([
        { productoId: p1, cantidad: 7 },
        { productoId: p2, cantidad: 5 },
      ]);

      const respuesta = await accion(id, 'confirmar').expect(200);

      expect(respuesta.body.estado).toBe('CONFIRMADA');
      expect(await leerExistencia(dataSource, p1)).toEqual({
        fisico: 10,
        reservado: 7,
      });
      expect(await leerExistencia(dataSource, p2)).toEqual({
        fisico: 5,
        reservado: 5,
      });
      expect(await contarMovimientos(dataSource, id, 'RESERVA')).toBe(2);
      expect(respuesta.body.historial).toMatchObject([
        { estadoAnterior: null, estadoNuevo: 'BORRADOR' },
        { estadoAnterior: 'BORRADOR', estadoNuevo: 'CONFIRMADA' },
      ]);
    });

    it('[obligatoria] si un producto no alcanza responde 409 con los faltantes y no reserva NINGUNO (RN-07)', async () => {
      const alcanza = await producto(10);
      const noAlcanza = await producto(3);
      const id = await borrador([
        { productoId: alcanza, cantidad: 5 },
        { productoId: noAlcanza, cantidad: 4 },
      ]);

      const respuesta = await accion(id, 'confirmar').expect(409);

      expect(respuesta.body).toMatchObject({
        codigo: 'INVENTARIO_INSUFICIENTE',
        detalles: [{ productoId: noAlcanza, solicitado: 4, disponible: 3 }],
      });
      expect((await leerExistencia(dataSource, alcanza)).reservado).toBe(0);
      expect((await leerExistencia(dataSource, noAlcanza)).reservado).toBe(0);
      expect(await contarMovimientos(dataSource, id, 'RESERVA')).toBe(0);
      const solicitud = await servidor().get(`/api/v1/solicitudes/${id}`);
      expect(solicitud.body.estado).toBe('BORRADOR');
    });

    it('confirmar otra vez responde 409 y no crea movimientos nuevos (RN-10)', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 2 }]);
      await accion(id, 'confirmar').expect(200);

      const respuesta = await accion(id, 'confirmar').expect(409);

      expect(respuesta.body).toMatchObject({
        codigo: 'TRANSICION_INVALIDA',
        detalles: { estadoActual: 'CONFIRMADA' },
      });
      expect((await leerExistencia(dataSource, p)).reservado).toBe(2);
      expect(await contarMovimientos(dataSource, id, 'RESERVA')).toBe(1);
    });

    it('un borrador sin renglones responde 400', async () => {
      const id = await borrador([]);
      const respuesta = await accion(id, 'confirmar').expect(400);
      expect(respuesta.body.codigo).toBe('SOLICITUD_SIN_RENGLONES');
      // No tiene productos, así que limpiar() no la encuentra: se borra aquí.
      await dataSource.query(
        `DELETE FROM historial_estado_solicitud WHERE solicitud_id = $1`,
        [id],
      );
      await dataSource.query(`DELETE FROM solicitud_despacho WHERE id = $1`, [
        id,
      ]);
    });

    it('responde 404 si la solicitud no existe', () => {
      return accion('00000000-0000-4000-8000-000000000000', 'confirmar').expect(
        404,
      );
    });
  });

  describe('cancelar (CU-06)', () => {
    it('[obligatoria] una confirmada libera lo reservado y deja un movimiento LIBERACION por renglón', async () => {
      const p1 = await producto(10);
      const p2 = await producto(10);
      const id = await borrador([
        { productoId: p1, cantidad: 4 },
        { productoId: p2, cantidad: 6 },
      ]);
      await accion(id, 'confirmar').expect(200);

      const respuesta = await accion(id, 'cancelar').expect(200);

      expect(respuesta.body.estado).toBe('CANCELADA');
      expect(await leerExistencia(dataSource, p1)).toEqual({
        fisico: 10,
        reservado: 0,
      });
      expect(await leerExistencia(dataSource, p2)).toEqual({
        fisico: 10,
        reservado: 0,
      });
      expect(await contarMovimientos(dataSource, id, 'LIBERACION')).toBe(2);
    });

    it('un borrador se cancela sin tocar el inventario (RN-02)', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 4 }]);

      await accion(id, 'cancelar').expect(200);

      expect(await leerExistencia(dataSource, p)).toEqual({
        fisico: 10,
        reservado: 0,
      });
      expect(await contarMovimientos(dataSource, id, 'LIBERACION')).toBe(0);
    });

    it('cancelar otra vez responde 409 y no crea movimientos (RN-10)', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 4 }]);
      await accion(id, 'confirmar').expect(200);
      await accion(id, 'cancelar').expect(200);

      await accion(id, 'cancelar').expect(409);

      expect(await contarMovimientos(dataSource, id, 'LIBERACION')).toBe(1);
    });

    it('una despachada no se cancela (RN-06)', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 4 }]);
      await accion(id, 'confirmar').expect(200);
      await accion(id, 'despachar').expect(200);

      await accion(id, 'cancelar').expect(409);

      expect(await leerExistencia(dataSource, p)).toEqual({
        fisico: 6,
        reservado: 0,
      });
    });
  });

  describe('despachar (CU-07)', () => {
    it('una confirmada baja físico y reservado, el disponible no cambia, y deja un movimiento SALIDA', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 7 }]);
      await accion(id, 'confirmar').expect(200);

      const respuesta = await accion(id, 'despachar').expect(200);

      expect(respuesta.body.estado).toBe('DESPACHADA');
      // Antes: físico 10, reservado 7, disponible 3. Después: 3, 0, 3.
      expect(await leerExistencia(dataSource, p)).toEqual({
        fisico: 3,
        reservado: 0,
      });
      expect(await contarMovimientos(dataSource, id, 'SALIDA')).toBe(1);
    });

    it('[obligatoria] despachar otra vez responde 409 y el físico no vuelve a bajar', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 7 }]);
      await accion(id, 'confirmar').expect(200);
      await accion(id, 'despachar').expect(200);

      const respuesta = await accion(id, 'despachar').expect(409);

      expect(respuesta.body.detalles.estadoActual).toBe('DESPACHADA');
      expect(await leerExistencia(dataSource, p)).toEqual({
        fisico: 3,
        reservado: 0,
      });
      expect(await contarMovimientos(dataSource, id, 'SALIDA')).toBe(1);
    });

    it('un borrador no se despacha (DD-02)', async () => {
      const p = await producto(10);
      const id = await borrador([{ productoId: p, cantidad: 1 }]);

      await accion(id, 'despachar').expect(409);

      expect(await leerExistencia(dataSource, p)).toEqual({
        fisico: 10,
        reservado: 0,
      });
    });
  });
});
