# Backend

API REST en NestJS con TypeORM y PostgreSQL. Ver [arquitectura](../docs/diagramas/arquitectura.md) y [ADR-0002](../docs/adr/0002-persistencia-de-datos.md).

## Requisitos

- Node.js LTS y npm.
- La base de datos levantada desde la raíz del repositorio: `docker compose up -d db`.
- Un `.env` en la raíz del repositorio (copia de `.env.example`). El backend lo lee desde ahí.

## Comandos

Desde `backend/`:

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run start:dev` | Arranca la API en modo desarrollo en `http://localhost:3001/api/v1` |
| `npm run build` | Compila a `dist/` |
| `npm test` | Pruebas unitarias (Jest) |
| `npm run test:e2e` | Pruebas de integración con Supertest contra el PostgreSQL de Docker |
| `npm run lint` | Lint con oxlint |
| `npm run migration:generate -- src/database/migrations/<Nombre>` | Genera una migración a partir de los cambios en las entidades |
| `npm run migration:create -- src/database/migrations/<Nombre>` | Crea una migración vacía para escribirla a mano |
| `npm run migration:run` | Aplica las migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración aplicada |
| `npm run migration:show` | Lista las migraciones y cuáles están aplicadas |

Comprobación rápida: `GET http://localhost:3001/api/v1/salud` responde `{"estado":"ok","baseDeDatos":"ok"}` si la API llega a la base.

## Estructura

```
src/
├── main.ts                 ← arranque: lee PORT y aplica configurarApp
├── configurar-app.ts       ← configuración HTTP común (prefijo /api/v1); la usan main y los e2e
├── app.module.ts           ← módulo raíz: configuración, conexión TypeORM y módulos
├── config/entorno.ts       ← valida las variables de entorno al arrancar
├── database/
│   ├── opciones-base-de-datos.ts ← única definición de la conexión
│   ├── data-source.ts      ← punto de entrada de la CLI de TypeORM
│   └── migrations/         ← migraciones versionadas
└── salud/                  ← GET /api/v1/salud
```

Los módulos de dominio (`inventario`, `solicitudes`, `dashboard`) se agregan en los siguientes pasos.
