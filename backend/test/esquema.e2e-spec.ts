import { Test } from '@nestjs/testing';
import { DataSource, QueryFailedError, QueryRunner } from 'typeorm';
import { AppModule } from '../src/app.module';

/**
 * Comprueba que la base de datos, por sí sola, rechaza los datos que romperían
 * las reglas de negocio (la «última defensa» de ADR-0002). Escribe SQL directo,
 * sin pasar por el dominio, como lo haría un error de programación.
 *
 * Cada caso corre dentro de una transacción que se revierte al final,
 * así la prueba no deja datos en la base.
 */
describe('Restricciones del esquema (e2e)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    dataSource = modulo.get(DataSource);
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  /** Ejecuta `prueba` en una transacción que siempre se revierte. */
  async function enTransaccionRevertida(
    prueba: (qr: QueryRunner) => Promise<void>,
  ): Promise<void> {
    const qr = dataSource.createQueryRunner();
    await qr.startTransaction();
    try {
      await prueba(qr);
    } finally {
      await qr.rollbackTransaction();
      await qr.release();
    }
  }

  /** Crea un producto con su existencia y devuelve el id del producto. */
  async function crearProducto(
    qr: QueryRunner,
    fisico = 10,
    reservado = 0,
  ): Promise<string> {
    const [{ id }] = (await qr.query(
      `INSERT INTO producto (codigo, nombre) VALUES ($1, 'Producto de prueba') RETURNING id`,
      [`TEST-${Date.now()}-${Math.random()}`.slice(0, 30)],
    )) as Array<{ id: string }>;
    await qr.query(
      `INSERT INTO existencia (producto_id, fisico, reservado) VALUES ($1, $2, $3)`,
      [id, fisico, reservado],
    );
    return id;
  }

  async function crearSolicitud(qr: QueryRunner): Promise<string> {
    const [{ id }] = (await qr.query(
      `INSERT INTO solicitud_despacho (codigo, solicitante) VALUES ($1, 'Prueba') RETURNING id`,
      [`T-${Date.now() % 1e9}-${Math.floor(Math.random() * 1e6)}`],
    )) as Array<{ id: string }>;
    return id;
  }

  /** Espera que la consulta falle por la restricción indicada (o por una de ellas). */
  async function esperarRechazo(
    consulta: Promise<unknown>,
    restriccion: string | string[],
  ): Promise<void> {
    const error: unknown = await consulta.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(QueryFailedError);
    const driverError = (error as QueryFailedError).driverError as {
      constraint?: string;
    };
    expect([restriccion].flat()).toContain(driverError.constraint);
  }

  describe('existencia (RN-01)', () => {
    it('rechaza un reservado mayor que el físico (disponible negativo)', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr, 10, 0);
        await esperarRechazo(
          qr.query(
            `UPDATE existencia SET reservado = 11 WHERE producto_id = $1`,
            [productoId],
          ),
          'existencia_disponible_chk',
        );
      }));

    // Un físico negativo rompe dos restricciones a la vez (fisico >= 0 y reservado <= fisico);
    // PostgreSQL informa la primera que evalúa, por eso se acepta cualquiera de las dos.
    it('rechaza un físico negativo', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        await esperarRechazo(
          qr.query(`UPDATE existencia SET fisico = -1 WHERE producto_id = $1`, [
            productoId,
          ]),
          ['existencia_fisico_chk', 'existencia_disponible_chk'],
        );
      }));

    it('rechaza una segunda existencia para el mismo producto', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        await esperarRechazo(
          qr.query(`INSERT INTO existencia (producto_id) VALUES ($1)`, [
            productoId,
          ]),
          'existencia_producto_uq',
        );
      }));
  });

  describe('movimiento_inventario (RN-09, RN-10)', () => {
    it('rechaza una cantidad cero', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        await esperarRechazo(
          qr.query(
            `INSERT INTO movimiento_inventario (producto_id, tipo, cantidad, clave_idempotencia)
             VALUES ($1, 'ENTRADA', 0, 'clave-cero')`,
            [productoId],
          ),
          'movimiento_cantidad_chk',
        );
      }));

    it('rechaza una ENTRADA sin clave de idempotencia', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        await esperarRechazo(
          qr.query(
            `INSERT INTO movimiento_inventario (producto_id, tipo, cantidad) VALUES ($1, 'ENTRADA', 5)`,
            [productoId],
          ),
          'movimiento_origen_chk',
        );
      }));

    it('rechaza una RESERVA sin solicitud de origen', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        await esperarRechazo(
          qr.query(
            `INSERT INTO movimiento_inventario (producto_id, tipo, cantidad) VALUES ($1, 'RESERVA', 5)`,
            [productoId],
          ),
          'movimiento_origen_chk',
        );
      }));

    it('rechaza la misma clave de idempotencia dos veces', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        const insertar = () =>
          qr.query(
            `INSERT INTO movimiento_inventario (producto_id, tipo, cantidad, clave_idempotencia)
             VALUES ($1, 'ENTRADA', 5, 'clave-repetida')`,
            [productoId],
          );
        await insertar();
        await esperarRechazo(insertar(), 'movimiento_clave_idempotencia_uq');
      }));

    it('rechaza dos SALIDA de la misma solicitud y producto (despacho duplicado)', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        const solicitudId = await crearSolicitud(qr);
        const insertar = () =>
          qr.query(
            `INSERT INTO movimiento_inventario (producto_id, tipo, cantidad, solicitud_id)
             VALUES ($1, 'SALIDA', 3, $2)`,
            [productoId, solicitudId],
          );
        await insertar();
        await esperarRechazo(
          insertar(),
          'movimiento_solicitud_producto_tipo_uq',
        );
      }));
  });

  describe('detalle_solicitud (D-12)', () => {
    it('rechaza el mismo producto dos veces en una solicitud', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        const solicitudId = await crearSolicitud(qr);
        const insertar = () =>
          qr.query(
            `INSERT INTO detalle_solicitud (solicitud_id, producto_id, cantidad) VALUES ($1, $2, 1)`,
            [solicitudId, productoId],
          );
        await insertar();
        await esperarRechazo(insertar(), 'detalle_solicitud_producto_uq');
      }));

    it('rechaza una cantidad cero', () =>
      enTransaccionRevertida(async (qr) => {
        const productoId = await crearProducto(qr);
        const solicitudId = await crearSolicitud(qr);
        await esperarRechazo(
          qr.query(
            `INSERT INTO detalle_solicitud (solicitud_id, producto_id, cantidad) VALUES ($1, $2, 0)`,
            [solicitudId, productoId],
          ),
          'detalle_cantidad_chk',
        );
      }));
  });
});
