# Frontend

Aplicación web en Next.js (App Router) con TypeScript y Tailwind CSS. Solo consume la API del backend: no tiene reglas de negocio ni base de datos. Ver [arquitectura](../docs/diagramas/arquitectura.md#vista-del-frontend).

## Requisitos

- Node.js LTS y npm.
- La API levantada (ver [backend/README.md](../backend/README.md)). Por defecto se espera en `http://localhost:3001/api/v1`.

## Comandos

Desde `frontend/`:

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run dev` | Arranca en modo desarrollo en `http://localhost:3000`. Al guardar un archivo, la página se actualiza sola |
| `npm run build` | Compila la versión de producción |
| `npm start` | Ejecuta la versión compilada |
| `npm run lint` | Lint con ESLint (reglas de Next.js y de React) |

Si la API está en otra dirección, se indica con la variable `NEXT_PUBLIC_API_URL`, por ejemplo en un archivo `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:3002/api/v1
```

## Estructura

```text
src/
├── app/                  ← una carpeta por ruta (App Router)
│   ├── layout.tsx        ← marco común de todas las pantallas: cabecera y menú
│   ├── globals.css       ← importa Tailwind y estilos base
│   ├── page.tsx          ← "/" (dashboard)
│   ├── productos/
│   │   ├── page.tsx      ← "/productos": listado con buscador
│   │   └── [id]/page.tsx ← "/productos/<id>": detalle, historial y entrada de mercancía
│   └── solicitudes/
│       ├── page.tsx      ← "/solicitudes": listado con filtro por estado
│       ├── nueva/page.tsx ← "/solicitudes/nueva": crear un borrador
│       └── [id]/page.tsx ← "/solicitudes/<id>": detalle, historial y acciones
├── components/           ← piezas visuales reutilizables; no saben de dónde vienen los datos
│   ├── menu-principal.tsx
│   ├── estados.tsx       ← Cargando, MensajeError y Vacio
│   ├── seccion.tsx
│   ├── tarjeta-indicador.tsx
│   ├── etiqueta-movimiento.tsx
│   ├── tabla-movimientos.tsx
│   ├── formulario-entrada.tsx  ← con validación y clave de idempotencia
│   ├── etiqueta-estado.tsx
│   ├── editor-renglones.tsx    ← filas producto + cantidad (crear y editar)
│   └── editar-renglones.tsx    ← edición de un borrador dentro del detalle
└── lib/                  ← lo que no es visual
    ├── api.ts            ← ÚNICO lugar que llama a la API
    ├── tipos.ts          ← forma de los datos que devuelve la API
    ├── use-datos.ts      ← hook para pedir datos y manejar cargando / error
    ├── formato.ts        ← fechas y nombres legibles
    ├── validaciones.ts   ← validaciones de formularios (cantidad entera > 0…)
    ├── clave-idempotencia.ts ← genera la Idempotency-Key de las entradas
    └── acciones-solicitud.ts ← qué botones mostrar en cada estado
```

Las rutas siguen las carpetas: `src/app/productos/page.tsx` es `/productos` y `src/app/productos/[id]/page.tsx` es `/productos/<id>` (los corchetes marcan una parte variable de la ruta).

## Cómo se pide un dato

Las pantallas son componentes de cliente (`"use client"`): el navegador descarga la página y luego pide los datos a la API.

1. La página llama a `useDatos(api.obtenerDashboard)`.
2. `useDatos` hace la petición después de que la página aparece y devuelve `{ datos, error, cargando, recargar }`.
3. La página muestra `<Cargando />`, `<MensajeError />` o los datos según el caso.

La API acepta llamadas del navegador solo desde la dirección del frontend (CORS), configurada en el backend con `FRONTEND_URL`.

## Imagen Docker

`docker compose up --build` (desde la raíz) construye la web con el [Dockerfile](Dockerfile):

- `output: "standalone"` (en `next.config.ts`) hace que `next build` deje en `.next/standalone` un `server.js` con solo lo necesario para ejecutar. La imagen copia eso más `.next/static` y `public`, y arranca con `node server.js`.
- `NEXT_PUBLIC_API_URL` se pasa como *build arg*: Next.js escribe su valor dentro del JavaScript al compilar. Por eso cambiar el puerto de la API exige reconstruir la imagen.
- La base es `node:24-slim` y no Alpine: en Alpine la compilación del CSS falla porque Turbopack no carga el binario nativo de lightningcss (lo usa Tailwind).
