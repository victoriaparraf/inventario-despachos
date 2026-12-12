import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { crearAppDePrueba, crearProducto, limpiar } from './ayudantes';

/**
 * Dashboard (CU-09) contra el PostgreSQL real.
 * La base puede tener otros datos (el seed), así que se comparan diferencias:
 * se lee el dashboard, se hace una operación y se comprueba cuánto cambió.
 */
describe('Dashboard (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const sufijo = Date.now().toString(36);
  const productos: string[] = [];

  beforeAll(async () => {
    ({ app, dataSource } = await crearAppDePrueba());
  });

  afterAll(async () => {
    await limpiar(dataSource, productos);
    await app.close();
  });

  const servidor = () => request(app.getHttpServer());
  const leerDashboard = async () =>
    (await servidor().get('/api/v1/dashboard').expect(200)).body;

  it('cuenta productos y lista los que no tienen disponible', async () => {
    const antes = await leerDashboard();
    const agotado = await crearProducto(dataSource, `E2E-D0-${sufijo}`, 0);
    const conStock = await crearProducto(dataSource, `E2E-D1-${sufijo}`, 5);
    productos.push(agotado, conStock);

    const despues = await leerDashboard();

    expect(despues.totalProductos).toBe(antes.totalProductos + 2);
    const ids = despues.productosSinDisponibilidad.map(
      (p: { id: string }) => p.id,
    );
    expect(ids).toContain(agotado);
    expect(ids).not.toContain(conStock);
  });

  it('pendientes = confirmadas (D-09); al despachar pasan a despachadas', async () => {
    const producto = await crearProducto(dataSource, `E2E-D2-${sufijo}`, 10);
    productos.push(producto);
    const { body: solicitud } = await servidor()
      .post('/api/v1/solicitudes')
      .send({
        solicitante: 'Tienda e2e',
        detalles: [{ productoId: producto, cantidad: 10 }],
      })
      .expect(201);

    const inicial = await leerDashboard();

    // Un borrador no cuenta como pendiente: todavía no reserva nada.
    await servidor()
      .post(`/api/v1/solicitudes/${solicitud.id}/confirmar`)
      .expect(200);
    const confirmada = await leerDashboard();
    expect(confirmada.solicitudesPendientes).toBe(
      inicial.solicitudesPendientes + 1,
    );
    // Reservó las 10 unidades: el producto se quedó sin disponible.
    expect(
      confirmada.productosSinDisponibilidad.map((p: { id: string }) => p.id),
    ).toContain(producto);

    await servidor()
      .post(`/api/v1/solicitudes/${solicitud.id}/despachar`)
      .expect(200);
    const despachada = await leerDashboard();
    expect(despachada.solicitudesPendientes).toBe(
      inicial.solicitudesPendientes,
    );
    expect(despachada.solicitudesDespachadas).toBe(
      inicial.solicitudesDespachadas + 1,
    );

    // El movimiento más reciente es la SALIDA recién hecha, con su producto y solicitud.
    expect(despachada.ultimosMovimientos[0]).toMatchObject({
      tipo: 'SALIDA',
      cantidad: 10,
      productoId: producto,
      productoCodigo: `E2E-D2-${sufijo}`,
      solicitudCodigo: solicitud.codigo,
    });
  });

  it('muestra como máximo los 10 últimos movimientos, del más reciente al más antiguo (D-10)', async () => {
    const { ultimosMovimientos } = await leerDashboard();

    expect(ultimosMovimientos.length).toBeLessThanOrEqual(10);
    const fechas = ultimosMovimientos.map((m: { fecha: string }) =>
      new Date(m.fecha).getTime(),
    );
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });
});
