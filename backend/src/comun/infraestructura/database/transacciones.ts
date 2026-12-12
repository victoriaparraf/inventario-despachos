import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

/**
 * Abre transacciones para los servicios de aplicación (ADR-0003).
 *
 * Uso en un servicio:
 *   await this.transacciones.ejecutar(async () => {
 *     ...todo lo que hagan los repositorios aquí dentro va en la MISMA transacción
 *   });
 *
 * Si la función lanza un error, se hace ROLLBACK de todo; si termina bien, COMMIT.
 *
 * Los repositorios piden `transacciones.manager` para hacer sus consultas: dentro de
 * ejecutar() reciben el de la transacción abierta y fuera de ella el normal. Así las
 * interfaces de repositorio del dominio no tienen que recibir objetos de TypeORM.
 */
@Injectable()
export class Transacciones {
  private readonly actual = new AsyncLocalStorage<EntityManager>();

  constructor(private readonly dataSource: DataSource) {}

  ejecutar<T>(trabajo: () => Promise<T>): Promise<T> {
    return this.dataSource.transaction((manager) =>
      this.actual.run(manager, trabajo),
    );
  }

  get manager(): EntityManager {
    return this.actual.getStore() ?? this.dataSource.manager;
  }
}
