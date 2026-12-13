# Architecture Decision Records

Cada ADR documenta una decisión de arquitectura con la estructura que pide la sección 6 del enunciado: contexto, alternativas consideradas, decisión, justificación, ventajas, desventajas, consecuencias y limitaciones.

| ADR | Decisión |
| --- | --- |
| [0001](0001-arquitectura-general.md) | Monolito modular en capas con NestJS y Next.js |
| [0002](0002-persistencia-de-datos.md) | PostgreSQL con TypeORM; se guardan físico y reservado |
| [0003](0003-consistencia-del-inventario.md) | Transacción única con bloqueo pesimista de filas e idempotencia por estado y por restricción |
