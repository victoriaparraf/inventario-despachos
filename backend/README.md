# Backend

API REST en NestJS con TypeORM y PostgreSQL. Ver [arquitectura](../docs/diagramas/arquitectura.md) y [ADR-0002](../docs/adr/0002-persistencia-de-datos.md).

## Requisitos

- Node.js LTS y npm.
- La base de datos levantada desde la raíz del repositorio: `docker compose up -d db`.
- Un `.env` en la raíz del repositorio (copia de `.env.example`). El backend lo lee desde ahí.
- El esquema creado y los datos de prueba cargados: `npm run migration:run` y luego `npm run seed`.

## Comandos

Desde `backend/`:

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run start:dev` | Arranca la API en modo desarrollo en `http://localhost:3001/api/v1` |
| `npm run build` | Compila a `dist/` |
| `npm test` | Pruebas unitarias (Jest) |
| `npm run test:e2e` | Pruebas de integración con Supertest contra una base de pruebas propia (ver [Pruebas](#pruebas)) |
| `npm run lint` | Lint con oxlint |
| `npm run migration:generate -- src/comun/infraestructura/database/migrations/<Nombre>` | Genera una migración a partir de los cambios en las entidades |
| `npm run migration:create -- src/comun/infraestructura/database/migrations/<Nombre>` | Crea una migración vacía para escribirla a mano |
| `npm run migration:run` | Aplica las migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración aplicada |
| `npm run migration:show` | Lista las migraciones y cuáles están aplicadas |
| `npm run seed` | Carga 10 productos de prueba con existencias variadas (no hace nada si ya hay productos) |

Comprobación rápida: `GET http://localhost:3001/api/v1/salud` responde `{"estado":"ok","baseDeDatos":"ok"}` si la API llega a la base. La documentación interactiva está en `http://localhost:3001/api/docs`.

## Errores

Todas las respuestas de error tienen la misma forma:

```json
{ "statusCode": 409, "codigo": "TRANSICION_INVALIDA", "mensaje": "La solicitud ya está Confirmada.", "detalles": {} }
```

Un error de negocio se crea extendiendo `ErrorDeDominio` con una categoría (`VALIDACION` → 400, `NO_ENCONTRADO` → 404, `CONFLICTO` → 409). El `FiltroDeErrores` hace la traducción, y además convierte las violaciones de `CHECK`/`UNIQUE` de PostgreSQL en 409 y cualquier error inesperado en 500 sin detalles internos.

## Estructura

Cada módulo de negocio sigue la misma forma:

```
<modulo>/
├── <modulo>.module.ts
├── aplicacion/
│   ├── dto/entrada/ y dto/respuesta/   ← datos que reciben y devuelven los servicios
│   └── servicios/comandos/ y servicios/consultas/   ← un servicio por caso de uso
├── dominio/
│   ├── entidades/      ← clases con las reglas de negocio
│   ├── repositorio/    ← interfaz del repositorio (el dominio no conoce TypeORM)
│   ├── enums/
│   └── errores/
└── infraestructura/
    ├── controlador/    ← rutas REST
    ├── dto/            ← cuerpo de las peticiones, validado con class-validator
    ├── repositorio/    ← implementación del repositorio con TypeORM
    └── typeorm/        ← entidades de las tablas (*.entity.ts)
```

Estado actual:

```
src/
├── main.ts                       ← arranque
├── app.module.ts                 ← módulo raíz: configuración, conexión TypeORM y módulos
├── comun/
│   ├── comun.module.ts           ← módulo global que comparte Transacciones
│   ├── dominio/errores/          ← ErrorDeDominio (base de los errores de negocio) y NoEncontrado
│   └── infraestructura/
│       ├── config/               ← entorno.ts, configurar-app.ts (prefijo, validación, filtro), configurar-swagger.ts
│       ├── database/             ← conexión, Transacciones, data-source de la CLI, seed y migrations/
│       ├── dto/                  ← RespuestaError (forma de todos los errores)
│       ├── excepciones/          ← EntradaInvalida (400 de validación)
│       └── filtros/              ← FiltroDeErrores (errores → 400/404/409/500)
├── dashboard/                    ← GET /dashboard: los cinco indicadores de RF-12 (solo lectura, sin entidades de dominio)
├── salud/                        ← GET /api/v1/salud
├── inventario/                   ← GET /productos, /productos/:id, /productos/:id/movimientos y POST /productos/:id/entradas
│   ├── aplicacion/               ← servicios: buscar, obtener, listar movimientos, registrar entrada
│   ├── dominio/                  ← entidad Existencia (reglas), errores, enums e interfaces de repositorio
│   └── infraestructura/          ← controlador, DTO, repositorios y entidades TypeORM
└── solicitudes/                  ← crear, editar renglones, confirmar, cancelar, despachar, listar y detalle
    ├── aplicacion/               ← servicios (comandos y consultas) y bloqueos.ts: el orden de bloqueo de ADR-0003
    ├── dominio/                  ← entidad Solicitud (renglones y tabla de transiciones), errores, enums e interfaz de repositorio
    └── infraestructura/          ← controlador, DTO, repositorio y entidades TypeORM
```

## Pruebas

- **Unitarias** (`npm test`): las reglas de las entidades `Existencia` y `Solicitud`, sin base de datos.
- **e2e** (`npm run test:e2e`): la API completa contra PostgreSQL real. Necesitan la base de Docker levantada.
  - Usan una base aparte, `<POSTGRES_DB>_pruebas` (por defecto `inventario_pruebas`), en el mismo contenedor. Antes de cada corrida, `test/preparar-base-de-pruebas.ts` la borra, la crea vacía y le aplica las migraciones. Los datos de desarrollo nunca se tocan.
  - Pruebas obligatorias de la sección 9: `test/solicitudes-transiciones.e2e-spec.ts`.
  - Prueba de concurrencia (dos confirmaciones simultáneas de 7 sobre un disponible de 10): `test/concurrencia.e2e-spec.ts`.

### Prueba manual de concurrencia

Para verlo sin Jest, con la API levantada y el seed cargado (Git Bash en Windows, o cualquier terminal en Linux y macOS):

```bash
bash scripts/demo-concurrencia.sh
```

El script crea dos borradores de 7 unidades de LEC-001 (físico 10), los confirma a la vez con dos `curl` en paralelo y muestra el resultado: uno responde 200, el otro 409, y el reservado queda en 7. Al final cancela las dos solicitudes para dejar el inventario como estaba. Si la API está en otro puerto: `API=http://localhost:3002/api/v1 bash scripts/demo-concurrencia.sh`.

## Docker

`Dockerfile` construye la imagen en dos etapas: una compila con todas las dependencias y la otra solo lleva `dist/` y las dependencias de producción, y corre sin usuario root. Al arrancar, el contenedor aplica las migraciones pendientes, carga el seed (si la base está vacía) y levanta la API.

Desde la raíz del repositorio, `docker compose up -d --build` levanta la base y la API. Dentro de Compose la API se conecta a la base por el nombre del servicio (`db`) y su puerto interno (5432). En tu máquina queda publicada en el puerto `BACKEND_PORT` del `.env` (3001 por defecto); si a la vez corres `npm run start:dev`, cambia uno de los dos puertos.

## Transacciones

Un servicio que modifica datos envuelve su trabajo en `transacciones.ejecutar(async () => { ... })`. Todo lo que hagan los repositorios dentro va en la misma transacción: si algo falla, se revierte todo. Los repositorios toman la conexión de `transacciones.manager`, así que las interfaces del dominio no dependen de TypeORM.

## Esquema y migraciones

Las entidades TypeORM declaran también las restricciones de la base (`@Check`, `@Unique`, `@Index`), así que `npm run migration:generate` produce una migración que coincide con ellas. Para comprobar que entidades y base no se han desalineado, `migration:generate` debe responder *No changes in database schema were found*.
