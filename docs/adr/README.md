# Architecture Decision Records

Cada ADR documenta una decisión de arquitectura con la estructura que pide la sección 6 del enunciado: contexto, alternativas consideradas, decisión, justificación, ventajas, desventajas, consecuencias y limitaciones.

| ADR | Decisión | Estado |
| --- | --- | --- |
| [0001](0001-arquitectura-general.md) | Monolito modular en capas con NestJS y Next.js | Aceptada |
| [0002](0002-persistencia-de-datos.md) | PostgreSQL con TypeORM; se guardan físico y reservado | Aceptada |
| [0003](0003-consistencia-del-inventario.md) | Transacción única con bloqueo pesimista de filas e idempotencia por estado y por restricción | Aceptada |

Un ADR aceptado no se reescribe. Si una decisión cambia, se crea un ADR nuevo que la reemplaza y el anterior pasa a estado «Reemplazada por ADR-xxxx».
