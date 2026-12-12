import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Secuencia para el código legible de las solicitudes (SOL-000001, SOL-000002…).
 * Una secuencia de PostgreSQL nunca entrega el mismo número dos veces, aunque
 * dos operadores creen solicitudes a la vez.
 */
export class SecuenciaCodigoSolicitud1797096296267 implements MigrationInterface {
  name = 'SecuenciaCodigoSolicitud1797096296267';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SEQUENCE "solicitud_codigo_seq"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP SEQUENCE "solicitud_codigo_seq"`);
  }
}
