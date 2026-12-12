# Inventario y despachos

Sistema web interno para que una empresa de distribución gestione su **inventario** y sus **solicitudes de despacho** sin que dos operadores puedan comprometer la misma mercancía a la vez.

Es la solución a la prueba técnica *Full Stack Developer Jr. · Inventario y gestión de despachos* de Byte Services. El enunciado evalúa más el razonamiento que la cantidad de código, así que este README explica **de dónde sale cada regla y cada decisión**.

> **Estado actual:** la API y la web están implementadas y se levantan juntas con Docker Compose. Faltan tres textos de la entrega: el cuestionario de dominio, las limitaciones y el uso de IA (ver [Pendiente en este README](#pendiente-en-este-readme)).

## Contenido

- [El problema en una línea](#el-problema-en-una-línea)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Cómo ejecutar](#cómo-ejecutar)
- [Datos de prueba](#datos-de-prueba)
- [Pruebas automatizadas](#pruebas-automatizadas)
- [Documentación](#documentación)
- [Criterio para tomar decisiones](#criterio-para-tomar-decisiones)
- [Decisiones de dominio](#decisiones-de-dominio)
- [Pendiente en este README](#pendiente-en-este-readme)

## El problema en una línea

El centro de la prueba no es el CRUD. Es que **el disponible nunca quede negativo** (RN-01), que **dos reservas simultáneas no rompan la consistencia** (RN-08) y que **una operación repetida no duplique movimientos** (RN-10). Esas tres reglas se resuelven en PostgreSQL con transacciones, bloqueo de filas y restricciones, no en la interfaz.

La relación entre las tres cantidades del inventario es:

```
disponible = físico − reservado
```

Los códigos RF-xx (requerimientos funcionales) y RN-xx (reglas de negocio) que aparecen en todo el repositorio están definidos en [docs/requisitos.md](docs/requisitos.md).

## Stack tecnológico

El enunciado deja el stack libre, pero pide justificarlo. La justificación completa de la arquitectura y la persistencia está en los ADR.

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Lenguaje | TypeScript (modo `strict`) | Un solo lenguaje en front y back. Los estados de la solicitud se modelan como tipos, y el compilador detecta transiciones mal escritas |
| Backend | NestJS | Módulos, inyección de dependencias, `ValidationPipe` para validar en servidor, *exception filters* para traducir errores de dominio a 400, 404 y 409, y `@nestjs/swagger` para documentar endpoints |
| Frontend | Next.js | Framework moderno con rutas listas. Solo consume la API de NestJS, no hace de backend, para no mezclar responsabilidades |
| Estilos | Tailwind CSS | Breakpoints (`sm`, `md`, `lg`) que resuelven el diseño responsive rápido; se integra de fábrica con Next.js |
| Base de datos | PostgreSQL | Transacciones ACID, `SELECT … FOR UPDATE`, restricciones `CHECK` y `UNIQUE`. Es la pieza que de verdad protege RN-01, RN-08 y RN-10 |
| Acceso a datos | TypeORM | Bloqueo de filas nativo en sus consultas (`lock: { mode: "pessimistic_write" }`), transacciones con `EntityManager`, migraciones e integración oficial con NestJS |
| Pruebas | Jest + Supertest | Jest viene configurado con NestJS. Supertest llama a la API real, lo que sirve para las 4 pruebas obligatorias y para lanzar dos confirmaciones en paralelo en la prueba de concurrencia |
| Base para pruebas | PostgreSQL real en Docker | Una base en memoria (SQLite) no bloquea filas como PostgreSQL; la prueba de concurrencia no probaría nada |
| Ejecución | Docker Compose | El evaluador levanta base, API y frontend con un solo comando, sin instalar nada más |
| Repositorio | Monorepo | Un solo enlace, un solo historial de commits y un solo comando para levantar todo |

## Estructura del repositorio

```
inventario-despachos/
├── README.md              ← este archivo: decisiones y cómo ejecutar
├── docker-compose.yml     ← base de datos, API y web con un solo comando
├── .env.example           ← variables de entorno (copiar a .env)
├── backend/               ← API REST en NestJS (ver backend/README.md)
├── frontend/              ← aplicación web en Next.js (ver frontend/README.md)
└── docs/
    ├── README.md          ← índice de la documentación
    ├── requisitos.md      ← RF, RN, reglas adicionales, actores e historias
    ├── diagramas/         ← casos de uso, estados, E-R, arquitectura y secuencia
    └── adr/               ← Architecture Decision Records
```

## Cómo ejecutar

Requisitos: Docker con Docker Compose.

```bash
git clone <url-del-repositorio>
cd inventario-despachos
cp .env.example .env
docker compose up --build
```

Con eso quedan arriba tres servicios, en orden: PostgreSQL, la API (espera a que la base esté lista) y la web (espera a que la API esté lista). Al arrancar, la API aplica las migraciones y carga los datos de prueba (solo la primera vez).

- **Web:** http://localhost:3000
- **API:** http://localhost:3001/api/v1 (comprobación: `/api/v1/salud`)
- **Documentación de los endpoints (Swagger):** http://localhost:3001/api/docs

Si algún puerto está ocupado, cámbialo en `.env`: `DB_PORT` (por defecto 5433), `BACKEND_PORT` (3001) y `FRONTEND_PORT` (3000). Después de cambiar `BACKEND_PORT` hay que reconstruir la web (`docker compose up --build`), porque la dirección de la API queda escrita en su código al compilar.

Para empezar de cero (borra los datos): `docker compose down -v`.

Para desarrollar sin Docker, ver [backend/README.md](backend/README.md) y [frontend/README.md](frontend/README.md).

## Datos de prueba

El seed carga 10 productos, cada uno con una `ENTRADA` inicial en su historial. Están pensados para probar los casos importantes:

| Producto | Físico | Para probar |
| --- | --- | --- |
| ARR-001 Arroz blanco 1 kg | 500 | Flujo normal |
| ACE-001 Aceite de girasol 1 L | 240 | Flujo normal |
| HAR-001 Harina de maíz 1 kg | 320 | Flujo normal |
| AZU-001 Azúcar refinada 1 kg | 150 | Flujo normal |
| CAF-001 Café molido 500 g | 60 | Flujo normal |
| PAS-001 Pasta corta 500 g | 35 | Flujo normal |
| LEC-001 Leche en polvo 400 g | 10 | Concurrencia: dos solicitudes de 7 compiten por 10 (`backend/scripts/demo-concurrencia.sh`) |
| ATU-001 Atún en lata 170 g | 4 | Inventario insuficiente: pedir más de 4 y confirmar |
| DET-001 Detergente en polvo 1 kg | 0 | Sin disponibilidad (aparece en el dashboard) |
| JAB-001 Jabón de tocador 3 unidades | 0 | Sin disponibilidad (aparece en el dashboard) |

No se cargan solicitudes: se crean desde la web para recorrer el flujo completo.

## Pruebas automatizadas

Se ejecutan desde `backend/` y necesitan la base de Docker encendida (`docker compose up -d db`):

```bash
npm test           # pruebas unitarias del dominio y los servicios
npm run test:e2e   # la API real contra PostgreSQL real
```

Las pruebas e2e usan una base aparte (`inventario_pruebas`) que se borra y se recrea en cada ejecución, así que no tocan los datos de desarrollo. Incluyen las 4 pruebas que pide el enunciado; la de concurrencia lanza dos confirmaciones a la vez y comprueba que solo una reserva. Detalle en [backend/README.md](backend/README.md).

## Documentación

| Documento | Qué contiene | Entregable del enunciado |
| --- | --- | --- |
| [Requisitos](docs/requisitos.md) | RF, RN, reglas adicionales, actores e historias con criterios de aceptación | Secciones 3 y 4 |
| [Diagrama de estados](docs/diagramas/estados-solicitud.md) | Transiciones permitidas de una solicitud y su justificación | Sección 3.3 |
| [Diagrama entidad-relación](docs/diagramas/entidad-relacion.md) | Tablas, claves y restricciones | Sección 11 |
| [Diagrama de arquitectura](docs/diagramas/arquitectura.md) | Componentes, capas y endpoints REST | Sección 11 |
| [ADR-0001 Arquitectura general](docs/adr/0001-arquitectura-general.md) | Monolito modular en capas | Sección 6 |
| [ADR-0002 Persistencia de datos](docs/adr/0002-persistencia-de-datos.md) | PostgreSQL + TypeORM, existencias guardadas, migraciones | Sección 6 |
| [ADR-0003 Consistencia del inventario](docs/adr/0003-consistencia-del-inventario.md) | Transacciones, bloqueo de filas e idempotencia | Sección 6 |
| Cuestionario de dominio | Respuestas a las 8 preguntas | Sección 7 (pendiente) |
| Limitaciones y deuda técnica | Qué quedó fuera y cómo se haría | Sección 11 (pendiente) |
| Uso de IA | Cómo se usó y qué se corrigió | Sección 10 (pendiente) |

## Criterio para tomar decisiones

No hubo forma de consultar a Byte, así que cada punto que el enunciado deja abierto se cerró con una decisión propia (ver [reglas adicionales interpretadas](docs/requisitos.md#reglas-adicionales-interpretadas)). El enunciado lo autoriza: *«cualquier regla adicional o situación no contemplada deberá ser interpretada, documentada y justificada»*.

Todas las decisiones siguen la misma regla, en este orden:

1. **Integridad primero.** Si una opción arriesga una regla de negocio, se descarta. Después viene la eficiencia y después la mantenibilidad.
2. **Lo que dice el enunciado.** Si el texto da una pista, manda.
3. **KISS y YAGNI.** Entre dos opciones válidas, la más simple. Lo que nadie pidió queda como mejora documentada; el enunciado exige *«evitar complejidad innecesaria»*.
4. **Trazabilidad.** Ante la duda, la opción que no borra historia (RN-09).
5. **Que se pueda ampliar.** La opción no debe cerrar la puerta a mejoras como varios almacenes (pregunta 08 del cuestionario).

## Decisiones de dominio

### DD-01. Se guardan físico y reservado; el disponible se calcula

- **Decisión:** la tabla `existencia` guarda dos números, `fisico` y `reservado`. El disponible es siempre `fisico − reservado`.
- **Por qué:** un dato derivado no se guarda, salvo decisión consciente. Si se guardaran los tres, una actualización a medias podría dejarlos en desacuerdo. Con dos números, la base protege RN-01 con restricciones `CHECK`: `fisico ≥ 0`, `reservado ≥ 0` y `reservado ≤ fisico`. Esa última es lo mismo que `disponible ≥ 0`.
- **Descartado:** guardar también el disponible (redundancia sin beneficio). Calcular todo sumando la tabla de movimientos en cada consulta: hace más lenta cada lectura y complica bloquear el saldo cuando dos operadores compiten.
- **Consecuencia:** existencias y movimientos se escriben en la **misma transacción**, para que el saldo y su historial nunca se separen. Detalle en [ADR-0002](docs/adr/0002-persistencia-de-datos.md).

### DD-02. Estados y transiciones de la solicitud

| Desde | Hacia | Efecto en inventario | Regla |
| --- | --- | --- | --- |
| Borrador | Confirmada | Reserva todos los renglones o ninguno | RN-03, RN-07 |
| Borrador | Cancelada | Ninguno | RN-02 |
| Confirmada | Cancelada | Libera lo reservado | RN-04 |
| Confirmada | Despachada | Baja físico y reservado | RN-05 |
| Cancelada | (ninguno) | Estado final | Decisión propia: para retomarla se crea otra |
| Despachada | (ninguno) | Estado final | RN-06 |

- **Por qué:** son las únicas transiciones que exigen las reglas del enunciado. Solo un borrador se puede editar.
- **Descartado:** Borrador → Despachada (saltaría la reserva y dejaría salir mercancía sin verificar disponibilidad); Confirmada → Borrador (obligaría a recalcular reservas en caliente; para cambiar una confirmada se cancela y se crea otra); reactivar una cancelada (abre caminos que el enunciado no pide).
- Cualquier otra transición se rechaza con un error de dominio que la API traduce a **409 Conflict**. Diagrama en [estados-solicitud.md](docs/diagramas/estados-solicitud.md).

### DD-03. Los movimientos registran reservas y liberaciones, no solo entradas y salidas

- **Decisión:** cuatro tipos de movimiento: `ENTRADA`, `RESERVA`, `LIBERACION` y `SALIDA`. Cada uno guarda producto, cantidad, fecha y origen (la solicitud que lo causó o la clave de la entrada).
- **Por qué:** RN-09 dice que **toda** operación que afecte al inventario debe ser trazable, y reservar afecta el disponible. Con los cuatro tipos se puede reconstruir y auditar el reservado de cualquier producto.
- **Descartado:** registrar solo entradas y salidas físicas; no explicaría por qué cambió el disponible.
- **Consecuencia para RN-10:** como cada movimiento guarda su origen, la base puede impedir duplicados: no puede existir dos veces la `SALIDA` de la misma solicitud y el mismo producto. Detalle en [ADR-0003](docs/adr/0003-consistencia-del-inventario.md).

## Pendiente en este README

- Cuestionario de dominio (sección 7 del enunciado).
- Limitaciones y deuda técnica (sección 11).
- Uso de IA (sección 10).
