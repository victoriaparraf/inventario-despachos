# Diagrama de arquitectura

Un frontend Next.js que consume una API REST en NestJS (monolito modular en capas), con PostgreSQL como única fuente de verdad. Los tres corren en contenedores con Docker Compose. La justificación está en [ADR-0001](../adr/0001-arquitectura-general.md).

## Dos niveles de arquitectura

La arquitectura se describe en dos niveles, porque la palabra «capa» se usa en los dos con sentidos distintos:

1. **Arquitectura del sistema (tres niveles).** Cómo se reparte el sistema completo: el **frontend** es la presentación (lo que ve el usuario), el **backend** es la lógica y la **base de datos** guarda la información. A este nivel, la presentación es el frontend.
2. **Arquitectura interna de cada aplicación.** Cómo se organiza el código dentro del backend y dentro del frontend. Cada uno tiene sus propias partes.

## Vista del sistema (despliegue)

```mermaid
flowchart LR
    U(["👤 Operador / Encargado / Supervisor<br/>navegador, escritorio o móvil"])

    subgraph DC["docker compose"]
        direction LR
        FE["<b>frontend</b> · presentación<br/>Next.js + Tailwind CSS<br/>puerto 3000"]
        BE["<b>backend</b> · lógica<br/>NestJS · API REST /api/v1<br/>Swagger en /api/docs<br/>puerto 3001"]
        DB[("<b>db</b> · datos<br/>PostgreSQL<br/>puerto 5432")]
    end

    U -- "abre la aplicación" --> FE
    U -. "el navegador llama a la API<br/>HTTP + JSON" .-> BE
    BE -- "TypeORM<br/>transacciones + FOR UPDATE" --> DB
```

Next.js entrega las pantallas al navegador, y es el navegador el que llama a la API (línea punteada). La configuración (cadena de conexión, puertos, URL pública de la API) llega por variables de entorno desde `.env`, con un `.env.example` versionado.

## Arquitectura interna del backend

Cada módulo de NestJS (Inventario, Solicitudes, Dashboard) tiene tres capas: **dominio**, **aplicación** e **infraestructura**. Infraestructura agrupa todo lo que habla con el mundo exterior, en las dos direcciones: lo que **entra** (las peticiones HTTP, a través de los controladores) y lo que **sale** (la base de datos, a través de los repositorios). Es la idea de la arquitectura limpia y hexagonal: el dominio y la aplicación están en el centro, y todo lo técnico queda en el borde.

Las dependencias apuntan hacia el centro: infraestructura conoce a aplicación y aplicación conoce a dominio, nunca al revés. El dominio no depende de NestJS ni de TypeORM.

```mermaid
flowchart TB
    CL(["Frontend u otro cliente HTTP"])
    subgraph I["Capa de infraestructura"]
        direction LR
        subgraph IH["controlador/ y dto/ (entrada)"]
            C["Controladores<br/>rutas REST · DTO validados con class-validator<br/>documentados con @nestjs/swagger"]
            F["Filtro de excepciones<br/>error de dominio → código HTTP"]
        end
        subgraph IP["repositorio/ y typeorm/ (salida)"]
            R["Repositorios TypeORM<br/>entidades de persistencia y migraciones"]
        end
    end
    subgraph A["Capa de aplicación"]
        S["Casos de uso<br/>abren la transacción, bloquean filas,<br/>orquestan dominio y repositorios"]
    end
    subgraph D["Capa de dominio"]
        E["Entidades con reglas<br/>Solicitud: transiciones de estado<br/>Existencia: reservar, liberar, recibir, despachar"]
        X["Errores de dominio<br/>TransicionInvalida · InventarioInsuficiente · NoEncontrado"]
    end
    DB[("PostgreSQL<br/>CHECK · UNIQUE · FK")]

    CL --> C
    C --> S
    S --> E
    S --> R
    E -.-> X
    X -.-> F
    R --> DB
```

Estructura de carpetas de un módulo:

```
src/solicitudes/
├── solicitudes.module.ts
├── aplicacion/
│   ├── dto/entrada/ y dto/respuesta/
│   └── servicios/comandos/ (confirmar, cancelar, despachar…) y servicios/consultas/
├── dominio/
│   ├── entidades/      ← clases con las reglas (transiciones de estado)
│   ├── repositorio/    ← interfaz del repositorio
│   ├── enums/          ← estados
│   └── errores/        ← TransicionInvalida…
└── infraestructura/
    ├── controlador/    ← rutas REST
    ├── dto/            ← cuerpo de las peticiones con class-validator
    ├── repositorio/    ← implementación con TypeORM
    └── typeorm/        ← entidades de las tablas
```

Lo común a todos los módulos (errores base, filtro de errores, configuración, conexión, migraciones y seed) vive en `src/comun/` con la misma división en `dominio/` e `infraestructura/`.

### Responsabilidad de cada capa del backend

| Capa | Hace | No hace |
| --- | --- | --- |
| Infraestructura · controlador y dto | Recibe HTTP, valida la forma de los datos (tipos, obligatorios, enteros > 0), devuelve códigos HTTP | Reglas de negocio |
| Infraestructura · repositorio y typeorm | Lee y escribe en PostgreSQL | Reglas de negocio |
| Aplicación | Un caso de uso por operación: abre la transacción, carga y bloquea filas, llama al dominio, guarda y registra movimientos | Decidir si una transición es válida |
| Dominio | Decide: si la transición es válida, si alcanza el disponible, cuánto sube o baja cada cantidad | Saber de HTTP o SQL |
| Base de datos | Última defensa: `CHECK (reservado <= fisico)`, UNIQUE de idempotencia | |

### Errores de dominio y códigos HTTP

| Situación | Error | HTTP |
| --- | --- | --- |
| Datos de entrada con forma inválida (cantidad 0, campo faltante, producto repetido) | Validación | 400 Bad Request |
| Producto o solicitud inexistente | `NoEncontrado` | 404 Not Found |
| Transición no permitida o repetida (confirmar dos veces, cancelar despachada) | `TransicionInvalida` | 409 Conflict |
| Disponible insuficiente al confirmar | `InventarioInsuficiente` (lista los productos) | 409 Conflict |
| Violación de CHECK o UNIQUE en la base (no debería llegar si el dominio funciona) | Conflicto de datos | 409 Conflict |
| Error inesperado | — | 500, sin detalles internos |

Se usa 409 y no 422 para el inventario insuficiente porque el cuerpo de la petición es válido; lo que choca es el **estado actual** del recurso, que es la definición de 409.

## Arquitectura interna del frontend

El frontend también tiene sus partes, pero es más delgado que el backend: **muestra datos, recoge lo que escribe el usuario y llama a la API**. No decide reglas de negocio; solo las refleja (por ejemplo, ocultar el botón «Despachar» en un borrador).

```mermaid
flowchart TB
    subgraph PG["Páginas (app/)"]
        PA["Una carpeta por ruta<br/>arma la pantalla con componentes<br/>y maneja estados de carga y error"]
    end
    subgraph CO["Componentes (components/)"]
        CC["Piezas reutilizables<br/>tabla, insignia de estado, formulario de renglones,<br/>tarjeta de indicador, mensajes de error"]
    end
    subgraph LB["Acceso a la API y utilidades (lib/)"]
        AP["api/: una función por endpoint<br/>fetch tipado · traduce 400, 404 y 409 a mensajes"]
        TV["tipos y validaciones<br/>tipos de las respuestas · reglas de formulario"]
    end
    API["API REST del backend"]

    PA --> CC
    PA --> AP
    CC --> TV
    AP --> TV
    AP -- "HTTP + JSON" --> API
```

### Responsabilidad de cada parte del frontend

| Parte | Hace | No hace |
| --- | --- | --- |
| Páginas | Una por ruta. Pide los datos, arma la pantalla y muestra carga, error o vacío | Llamar a `fetch` directamente ni repetir estilos |
| Componentes | Piezas visuales reutilizables y responsive con Tailwind | Saber de dónde vienen los datos |
| Acceso a la API | Concentra todas las llamadas HTTP en un solo lugar; si cambia una ruta, se cambia aquí | Decidir reglas de negocio |
| Tipos y validaciones | Define la forma de los datos y valida formularios antes de enviar (cantidad entera > 0, campos obligatorios) | Sustituir la validación del servidor |

Decisiones del frontend:

- **Las llamadas a la API se hacen desde el navegador** (componentes de cliente) y no desde el servidor de Next.js. Así hay una sola URL de la API (`NEXT_PUBLIC_API_URL`) y no hace falta distinguir entre la dirección interna de Docker y la externa. El backend habilita CORS para el origen del frontend.
- **Sin librerías de estado global** (Redux, Zustand) ni de caché de datos: cada pantalla pide lo que necesita al cargarse y vuelve a pedirlo tras una acción. Es suficiente para seis pantallas (KISS, YAGNI).
- **Validación de formularios con funciones propias** en `lib/`. La validación que manda es la del backend; la del frontend solo evita viajes inútiles y da mensajes inmediatos.

### Pantallas

| Ruta | Pantalla | Casos de uso |
| --- | --- | --- |
| `/` | Dashboard con los cinco indicadores | CU-09 |
| `/productos` | Listado con búsqueda y existencias | CU-01 |
| `/productos/[id]` | Detalle, historial de movimientos y formulario de entrada | CU-02, CU-03 |
| `/solicitudes` | Listado con filtro por estado | CU-08 |
| `/solicitudes/nueva` | Formulario de borrador con renglones | CU-04 |
| `/solicitudes/[id]` | Detalle, historial de estados y botones Confirmar, Cancelar, Despachar | CU-05, CU-06, CU-07, CU-08 |

Los botones de acción se muestran solo si la transición es válida en el estado actual y se deshabilitan mientras la petición está en curso. Eso mejora la experiencia, pero **no** es la protección: la protección está en el backend ([ADR-0003](../adr/0003-consistencia-del-inventario.md)).

## Endpoints REST

Prefijo `/api/v1`. La documentación interactiva se genera con Swagger en `/api/docs`.

| Método | Ruta | Caso de uso | Respuestas principales |
| --- | --- | --- | --- |
| GET | `/productos?busqueda=` | CU-01 | 200 |
| GET | `/productos/:id` | CU-01 | 200, 404 |
| GET | `/productos/:id/movimientos` | CU-03 | 200, 404 |
| POST | `/productos/:id/entradas` (cabecera `Idempotency-Key`) | CU-02 | 201, 200 si la clave ya existía, 400, 404 |
| GET | `/solicitudes?estado=` | CU-08 | 200 |
| GET | `/solicitudes/:id` (incluye renglones e historial) | CU-08 | 200, 404 |
| POST | `/solicitudes` | CU-04 | 201, 400 |
| PUT | `/solicitudes/:id/detalles` (solo en Borrador) | CU-04 | 200, 400, 404, 409 |
| POST | `/solicitudes/:id/confirmar` | CU-05 | 200, 404, 409 |
| POST | `/solicitudes/:id/cancelar` | CU-06 | 200, 404, 409 |
| POST | `/solicitudes/:id/despachar` | CU-07 | 200, 404, 409 |
| GET | `/dashboard` | CU-09 | 200 |

Las transiciones son `POST` a una acción y no un `PATCH` del campo `estado`, porque no son ediciones de un dato: cada una ejecuta reglas y mueve inventario. Así cada caso de uso tiene su ruta, su validación y su prueba.
