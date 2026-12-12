import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

/**
 * GET /api/v1/salud: confirma que la API está arriba y que llega a PostgreSQL.
 * Lo usará el healthcheck del contenedor del backend en Docker Compose.
 */
@Controller('salud')
export class SaludController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async comprobar(): Promise<{ estado: 'ok'; baseDeDatos: 'ok' }> {
    // Si la base no responde, la consulta lanza un error y la API devuelve 500.
    await this.dataSource.query('SELECT 1');
    return { estado: 'ok', baseDeDatos: 'ok' };
  }
}
