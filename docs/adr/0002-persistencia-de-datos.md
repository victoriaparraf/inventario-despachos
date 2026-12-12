# ADR-0002: Persistencia de datos

- **Estado:** Aceptada
- **Fecha:** 2026-12-12
- **Relacionado con:** RN-01, RN-09, RNF-06, RNF-08; pregunta 04 y 08 del cuestionario

## Contexto

El enunciado exige una base de datos relacional. Dentro de eso hay que decidir tres cosas:

1. **Qué motor** de base de datos.
2. **Cómo acceder** a él desde NestJS (ORM o SQL).
3. **Cómo representar las existencias**: la pregunta 04 pregunta si el disponible se guarda o se calcula.

Condiciones: el sistema es OLTP (muchas transacciones pequeñas que no pueden corromper datos), necesita bloquear filas para la concurrencia ([ADR-0003](0003-consistencia-del-inventario.md)), toda operación de inventario debe quedar registrada (RN-09) y el diseño no debe impedir varios almacenes en el futuro.

## Alternativas consideradas

**Motor**

| Alternativa | Comentario |
| --- | --- |
| PostgreSQL | ACID, `SELECT … FOR UPDATE`, CHECK, índices únicos parciales, tipos enum |
| MySQL / MariaDB | ACID y `FOR UPDATE` con InnoDB; los índices únicos parciales no existen |
| SQLite | Sin servidor; bloquea la base completa al escribir, no filas |

**Acceso a datos**

| Alternativa | Comentario |
| --- | --- |
| TypeORM | ORM con integración oficial en NestJS (`@nestjs/typeorm`), transacciones con `EntityManager` y bloqueo con `lock: { mode: "pessimistic_write" }` en sus consultas |
| Prisma | Muy buen tipado y migraciones; sus consultas `find` no soportan `FOR UPDATE`, hay que usar SQL crudo con `$queryRaw` ([issue](https://github.com/prisma/prisma/issues/17136)) |
| SQL puro con `pg` | Control total; mucho código repetido de mapeo y sin migraciones integradas |

**Representación de existencias**

| Alternativa | Comentario |
| --- | --- |
| E1. Guardar físico y reservado; calcular disponible | Dos números por producto, el disponible es una resta |
| E2. Guardar físico, reservado y disponible | Tres números que deben coincidir siempre |
| E3. No guardar saldos; sumarlos desde los movimientos | El saldo es la suma de todos los movimientos del producto (*event sourcing* simplificado) |

## Decisión

- **PostgreSQL** como motor.
- **TypeORM** para el acceso a datos, con **migraciones** versionadas (`synchronize: false`) y un **seed** que carga los datos de prueba.
- **E1:** la tabla `existencia` guarda `fisico` y `reservado`; el disponible se calcula como `fisico − reservado`. Cada cambio de existencias inserta además un `movimiento_inventario` en la misma transacción.
- Las reglas de integridad se declaran también en la base: `CHECK (reservado <= fisico)`, `CHECK (cantidad > 0)`, UNIQUE e índices únicos parciales.

Modelo completo en [entidad-relacion.md](../diagramas/entidad-relacion.md).

## Justificación

- **PostgreSQL:** tiene todas las herramientas que el problema necesita (bloqueo de filas, CHECK, índice único parcial para la idempotencia de RN-10). SQLite queda descartado porque bloquea toda la base y no permitiría demostrar la concurrencia de forma realista. MySQL serviría, pero el índice único parcial simplifica la restricción de movimientos duplicados.
- **TypeORM:** el punto decisivo es el bloqueo de filas. TypeORM lo ofrece en sus consultas normales; Prisma obliga a escribirlo en SQL crudo justo en la parte más delicada del sistema. Además tiene integración oficial con NestJS y ya hay experiencia previa con él, lo que ahorra horas.
- **Migraciones y no `synchronize`:** `synchronize` altera el esquema al arrancar y puede borrar columnas. Las migraciones dejan el esquema versionado en Git, junto al código, y el evaluador obtiene exactamente la misma base.
- **E1 frente a E2:** un dato derivado no se guarda salvo que haya una razón consciente. Con tres números, una actualización a medias puede dejarlos en desacuerdo («dos versiones de la verdad»). La resta es trivial y no justifica la redundancia.
- **E1 frente a E3:** E3 es el modelo más puro para la trazabilidad, pero cada lectura del disponible sumaría todo el historial, y para evitar que dos operadores reserven lo mismo habría que bloquear un conjunto de filas que crece con el tiempo. E1 bloquea **una** fila por producto. La trazabilidad que da E3 se consigue igual registrando los movimientos.
- **Restricciones en la base:** el dominio valida las reglas, pero la base es la última defensa. Si un error de programación intentara dejar el disponible negativo, el CHECK rechaza la escritura y la transacción se revierte.

## Ventajas

- El disponible siempre es coherente con físico y reservado: no hay forma de que se desincronicen.
- Lecturas rápidas: el disponible de cualquier producto es una resta sobre una fila.
- RN-01 queda protegida dos veces: en el dominio y en el `CHECK` de la base.
- Historial completo y auditable con cuatro tipos de movimiento.
- Esquema reproducible por migraciones y datos de prueba por seed.

## Desventajas

- El saldo (`existencia`) y el historial (`movimiento_inventario`) son información relacionada guardada en dos lugares. Si alguna operación olvidara insertar su movimiento, el saldo seguiría siendo correcto pero el historial quedaría incompleto. Se mitiga con un único método de servicio por operación que hace ambas cosas.
- TypeORM tiene comportamientos menos predecibles que el SQL directo (carga de relaciones, cascadas). Se mitiga con consultas explícitas y sin cascadas automáticas en las relaciones críticas.
- Separar entidades de dominio y de persistencia ([ADR-0001](0001-arquitectura-general.md)) agrega un mapeo.

## Consecuencias

- Toda operación que cambie `existencia` debe insertar su `movimiento_inventario` en la misma transacción. Es una regla de código revisable y probada.
- Las cantidades son `integer`, porque se despachan unidades; no se usan flotantes.
- El seed crea productos con existencias variadas: con disponible amplio, con poco disponible y con disponible cero, para poder probar el dashboard y la concurrencia.
- La conexión se configura por variables de entorno (`DATABASE_URL` o equivalentes).
- **Varios almacenes (pregunta 08):** como las existencias viven en su propia tabla, basta agregar `almacen_id` a `existencia`, `movimiento_inventario` y `detalle_solicitud` y cambiar la UNIQUE de existencia a `(producto_id, almacen_id)`. Productos, solicitudes y la máquina de estados no cambian.

## Limitaciones

- No hay movimientos de ajuste para corregir una entrada mal cargada (los movimientos son inmutables); queda como mejora.
- No se guarda el saldo resultante en cada movimiento. Para auditar el saldo en una fecha pasada habría que sumar movimientos; agregar columnas `saldo_fisico` y `saldo_reservado` sería una mejora barata.
- Sin réplicas ni respaldos automatizados (fuera de alcance: no hay despliegue).
