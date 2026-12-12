import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Esquema inicial: las seis tablas del diagrama entidad-relación
 * (docs/diagramas/entidad-relacion.md) con sus restricciones.
 *
 * Generada con `npm run migration:generate` a partir de las entidades y reordenada
 * a mano para leerla de arriba abajo. Se quitó un CREATE TYPE duplicado que TypeORM
 * genera cuando dos tablas comparten el enum estado_solicitud.
 */
export class EsquemaInicial1797092253829 implements MigrationInterface {
  name = 'EsquemaInicial1797092253829';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // --- Tipos enumerados ---
    await queryRunner.query(
      `CREATE TYPE "public"."tipo_movimiento" AS ENUM('ENTRADA', 'RESERVA', 'LIBERACION', 'SALIDA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."estado_solicitud" AS ENUM('BORRADOR', 'CONFIRMADA', 'CANCELADA', 'DESPACHADA')`,
    );

    // --- Inventario ---
    await queryRunner.query(
      `CREATE TABLE "producto" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "codigo" character varying(30) NOT NULL,
        "nombre" character varying(120) NOT NULL,
        "descripcion" text,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "producto_codigo_uq" UNIQUE ("codigo"),
        CONSTRAINT "producto_pk" PRIMARY KEY ("id")
      )`,
    );

    // RN-01 en SQL: existencia_disponible_chk (reservado <= fisico) equivale a disponible >= 0.
    await queryRunner.query(
      `CREATE TABLE "existencia" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "producto_id" uuid NOT NULL,
        "fisico" integer NOT NULL DEFAULT '0',
        "reservado" integer NOT NULL DEFAULT '0',
        "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "existencia_producto_uq" UNIQUE ("producto_id"),
        CONSTRAINT "existencia_disponible_chk" CHECK ("reservado" <= "fisico"),
        CONSTRAINT "existencia_reservado_chk" CHECK ("reservado" >= 0),
        CONSTRAINT "existencia_fisico_chk" CHECK ("fisico" >= 0),
        CONSTRAINT "existencia_pk" PRIMARY KEY ("id")
      )`,
    );

    // --- Solicitudes ---
    await queryRunner.query(
      `CREATE TABLE "solicitud_despacho" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "codigo" character varying(20) NOT NULL,
        "estado" "public"."estado_solicitud" NOT NULL DEFAULT 'BORRADOR',
        "solicitante" character varying(120) NOT NULL,
        "observaciones" text,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "solicitud_codigo_uq" UNIQUE ("codigo"),
        CONSTRAINT "solicitud_pk" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX "solicitud_estado_idx" ON "solicitud_despacho" ("estado")`,
    );

    await queryRunner.query(
      `CREATE TABLE "detalle_solicitud" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "solicitud_id" uuid NOT NULL,
        "producto_id" uuid NOT NULL,
        "cantidad" integer NOT NULL,
        CONSTRAINT "detalle_solicitud_producto_uq" UNIQUE ("solicitud_id", "producto_id"),
        CONSTRAINT "detalle_cantidad_chk" CHECK ("cantidad" > 0),
        CONSTRAINT "detalle_pk" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `CREATE TABLE "historial_estado_solicitud" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "solicitud_id" uuid NOT NULL,
        "estado_anterior" "public"."estado_solicitud",
        "estado_nuevo" "public"."estado_solicitud" NOT NULL,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "historial_pk" PRIMARY KEY ("id")
      )`,
    );

    // --- Movimientos (trazabilidad, RN-09) ---
    await queryRunner.query(
      `CREATE TABLE "movimiento_inventario" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "producto_id" uuid NOT NULL,
        "tipo" "public"."tipo_movimiento" NOT NULL,
        "cantidad" integer NOT NULL,
        "solicitud_id" uuid,
        "clave_idempotencia" character varying(64),
        "nota" text,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "movimiento_clave_idempotencia_uq" UNIQUE ("clave_idempotencia"),
        CONSTRAINT "movimiento_origen_chk" CHECK (("tipo" = 'ENTRADA' AND "solicitud_id" IS NULL AND "clave_idempotencia" IS NOT NULL) OR ("tipo" <> 'ENTRADA' AND "solicitud_id" IS NOT NULL)),
        CONSTRAINT "movimiento_cantidad_chk" CHECK ("cantidad" > 0),
        CONSTRAINT "movimiento_pk" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX "movimiento_fecha_idx" ON "movimiento_inventario" ("creado_en")`,
    );
    await queryRunner.query(
      `CREATE INDEX "movimiento_producto_fecha_idx" ON "movimiento_inventario" ("producto_id", "creado_en")`,
    );
    // RN-10 en SQL: una sola RESERVA, LIBERACION o SALIDA por solicitud y producto.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "movimiento_solicitud_producto_tipo_uq" ON "movimiento_inventario" ("solicitud_id", "producto_id", "tipo") WHERE "solicitud_id" IS NOT NULL`,
    );

    // --- Claves foráneas ---
    await queryRunner.query(
      `ALTER TABLE "existencia" ADD CONSTRAINT "existencia_producto_fk" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "detalle_solicitud" ADD CONSTRAINT "detalle_solicitud_fk" FOREIGN KEY ("solicitud_id") REFERENCES "solicitud_despacho"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "detalle_solicitud" ADD CONSTRAINT "detalle_producto_fk" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "historial_estado_solicitud" ADD CONSTRAINT "historial_solicitud_fk" FOREIGN KEY ("solicitud_id") REFERENCES "solicitud_despacho"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_producto_fk" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_solicitud_fk" FOREIGN KEY ("solicitud_id") REFERENCES "solicitud_despacho"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Al borrar las tablas se borran también sus índices y claves foráneas.
    await queryRunner.query(`DROP TABLE "movimiento_inventario"`);
    await queryRunner.query(`DROP TABLE "historial_estado_solicitud"`);
    await queryRunner.query(`DROP TABLE "detalle_solicitud"`);
    await queryRunner.query(`DROP TABLE "solicitud_despacho"`);
    await queryRunner.query(`DROP TABLE "existencia"`);
    await queryRunner.query(`DROP TABLE "producto"`);
    await queryRunner.query(`DROP TYPE "public"."estado_solicitud"`);
    await queryRunner.query(`DROP TYPE "public"."tipo_movimiento"`);
  }
}
