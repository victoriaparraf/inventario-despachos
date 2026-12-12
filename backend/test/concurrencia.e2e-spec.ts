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
 * Prueba de concurrencia de la sección 9 del enunciado (RN-08, ADR-0003).
 * Las peticiones salen a la vez con Promise.all contra el PostgreSQL real:
 * sin el bloqueo FOR UPDATE, ambas leerían el mismo disponible y las dos reservarían.
 */
describe('Concurrencia (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const sufijo = Date.now().toString(36);
  const productos: string[] = [];
  let contador = 0;

  beforeAll(async () => {
    ({ app, dataSource } = await crearAppDePrueba());
    // El pool abre las conexiones a PostgreSQL cuando hacen falta, y abrir una tarda
    // varios milisegundos. Sin este calentamiento, la segunda petición esperaría su
    // conexión mientras la primera termina, y las dos nunca coincidirían de verdad.
    await Promise.all(
      Array.from({ length: 4 }, () =>
        dataSource.query('SELECT pg_sleep(0.05)'),
      ),
    );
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
      `E2E-C${contador}-${sufijo}`,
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

  const accion = (id: string, nombre: 'confirmar' | 'despachar') =>
    servidor().post(`/api/v1/solicitudes/${id}/${nombre}`);

  it('[concurrencia] dos borradores de 7 sobre un disponible de 10: uno se confirma y el otro recibe 409 (CU-05)', async () => {
    const p = await producto(10);
    const a = await borrador([{ productoId: p, cantidad: 7 }]);
    const b = await borrador([{ productoId: p, cantidad: 7 }]);

    const respuestas = await Promise.all([
      accion(a, 'confirmar'),
      accion(b, 'confirmar'),
    ]);

    const estados = respuestas.map((r) => r.status).sort((x, y) => x - y);
    expect(estados).toEqual([200, 409]);
    const perdedora = respuestas.find((r) => r.status === 409);
    expect(perdedora?.body.codigo).toBe('INVENTARIO_INSUFICIENTE');

    expect(await leerExistencia(dataSource, p)).toEqual({
      fisico: 10,
      reservado: 7,
    });
    const reservas =
      (await contarMovimientos(dataSource, a, 'RESERVA')) +
      (await contarMovimientos(dataSource, b, 'RESERVA'));
    expect(reservas).toBe(1);
  });

  it('dos despachos simultáneos de la misma solicitud: solo uno tiene efecto (CU-07, RN-10)', async () => {
    const p = await producto(10);
    const id = await borrador([{ productoId: p, cantidad: 7 }]);
    await accion(id, 'confirmar').expect(200);

    const respuestas = await Promise.all([
      accion(id, 'despachar'),
      accion(id, 'despachar'),
    ]);

    const estados = respuestas.map((r) => r.status).sort((x, y) => x - y);
    expect(estados).toEqual([200, 409]);
    expect(await leerExistencia(dataSource, p)).toEqual({
      fisico: 3,
      reservado: 0,
    });
    expect(await contarMovimientos(dataSource, id, 'SALIDA')).toBe(1);
  });

  it('dos solicitudes con los mismos productos en orden inverso se confirman sin interbloqueo', async () => {
    // Si cada una bloqueara en el orden de sus renglones, A tomaría P1 y esperaría P2
    // mientras B toma P2 y espera P1. Al bloquear siempre ordenado por producto_id, no pasa.
    const p1 = await producto(10);
    const p2 = await producto(10);
    const a = await borrador([
      { productoId: p1, cantidad: 2 },
      { productoId: p2, cantidad: 2 },
    ]);
    const b = await borrador([
      { productoId: p2, cantidad: 3 },
      { productoId: p1, cantidad: 3 },
    ]);

    const respuestas = await Promise.all([
      accion(a, 'confirmar'),
      accion(b, 'confirmar'),
    ]);

    expect(respuestas.map((r) => r.status)).toEqual([200, 200]);
    expect((await leerExistencia(dataSource, p1)).reservado).toBe(5);
    expect((await leerExistencia(dataSource, p2)).reservado).toBe(5);
  });
});
