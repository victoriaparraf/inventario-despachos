import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

/**
 * GET /api/v1/salud: confirma que la API está arriba y que llega a PostgreSQL.
 * Lo usará el healthcheck del contenedor del backend en Docker Compose.
 */
@ApiTags('salud')
@Controller('salud')
export class SaludController {
  constructor(private readonly dataSource: DataSource) {}

  @ApiOperation({
    summary: 'Comprueba que la API y la base de datos responden',
  })
  @Get()
  async comprobar(): Promise<{ estado: 'ok'; baseDeDatos: 'ok' }> {
    // Si la base no responde, la consulta lanza un error y la API devuelve 500.
    await this.dataSource.query('SELECT 1');
    return { estado: 'ok', baseDeDatos: 'ok' };
  }
}
