# Diagrama entidad-relación

Seis tablas, todas implementadas. Una tabla `almacen` no se crea todavía, pero el diseño está preparado para ella (ver el final de este documento). Las restricciones que protegen las reglas de negocio están en la base de datos, no solo en el código, para que ni un error de programación ni una llamada directa a la API puedan romperlas.

```mermaid
erDiagram
    PRODUCTO ||--|| EXISTENCIA : "tiene"
    PRODUCTO ||--o{ MOVIMIENTO_INVENTARIO : "registra"
    PRODUCTO ||--o{ DETALLE_SOLICITUD : "aparece en"
    SOLICITUD_DESPACHO ||--o{ DETALLE_SOLICITUD : "contiene"
    SOLICITUD_DESPACHO ||--o{ HISTORIAL_ESTADO_SOLICITUD : "registra"
    SOLICITUD_DESPACHO |o--o{ MOVIMIENTO_INVENTARIO : "origina"

    PRODUCTO {
        uuid id PK
        varchar codigo UK "único, obligatorio"
        varchar nombre "obligatorio"
        text descripcion "opcional"
        timestamptz creado_en
    }
    EXISTENCIA {
        uuid id PK
        uuid producto_id FK,UK "una fila por producto"
        int fisico "CHECK >= 0"
        int reservado "CHECK >= 0 y <= fisico"
        timestamptz actualizado_en
    }
    MOVIMIENTO_INVENTARIO {
        uuid id PK
        uuid producto_id FK
        enum tipo "ENTRADA, RESERVA, LIBERACION, SALIDA"
        int cantidad "CHECK > 0"
        uuid solicitud_id FK "nulo solo en ENTRADA"
        varchar clave_idempotencia UK "solo en ENTRADA"
        text nota "opcional"
        timestamptz creado_en
    }
    SOLICITUD_DESPACHO {
        uuid id PK
        varchar codigo UK "legible, ej. SOL-000123"
        enum estado "BORRADOR, CONFIRMADA, CANCELADA, DESPACHADA"
        varchar solicitante "obligatorio"
        text observaciones "opcional"
        timestamptz creado_en
        timestamptz actualizado_en
    }
    DETALLE_SOLICITUD {
        uuid id PK
        uuid solicitud_id FK
        uuid producto_id FK
        int cantidad "CHECK > 0"
    }
    HISTORIAL_ESTADO_SOLICITUD {
        uuid id PK
        uuid solicitud_id FK
        enum estado_anterior "nulo al crear"
        enum estado_nuevo
        timestamptz creado_en
    }
```

## Diccionario de datos y restricciones

### PRODUCTO

Lo que se almacena y despacha. Solo lleva lo que usan las reglas y la búsqueda de RF-01: código, nombre y descripción.

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | Identificador que no revela cantidad de registros |
| codigo | varchar(30) | NOT NULL, UNIQUE | RF-01 busca por código; no puede repetirse |
| nombre | varchar(120) | NOT NULL | RF-01 busca por nombre |
| descripcion | text | NULL | Informativa |
| creado_en | timestamptz | NOT NULL, DEFAULT now() | Auditoría |

Índice: `codigo` (UNIQUE ya lo crea). La búsqueda por nombre o código usa `ILIKE '%texto%'` (contiene), que un índice sobre `lower(nombre)` no acelera; con el volumen de un sistema interno no hace falta índice. Si creciera, se usaría un índice trigram (`pg_trgm`).

### EXISTENCIA

Cuánto hay de un producto. Guarda físico y reservado; el disponible se calcula (DD-01).

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | |
| producto_id | uuid | FK → producto, NOT NULL, UNIQUE | Hoy, una existencia por producto |
| fisico | integer | NOT NULL, DEFAULT 0, `CHECK (fisico >= 0)` | Cantidades enteras: se despachan unidades |
| reservado | integer | NOT NULL, DEFAULT 0, `CHECK (reservado >= 0)` | |
| actualizado_en | timestamptz | NOT NULL | |

Restricción de tabla: `CHECK (reservado <= fisico)`. **Es RN-01 escrita en SQL**: equivale a `disponible >= 0`. Si el código tuviera un error, la base rechaza la escritura y la transacción se revierte.

Se separa de `PRODUCTO` (en vez de poner `fisico` y `reservado` en el producto) por dos motivos: la fila que se bloquea al reservar es pequeña y no interfiere con quien edita los datos del producto, y para varios almacenes basta agregar `almacen_id` y cambiar la UNIQUE a `(producto_id, almacen_id)` (pregunta 08).

### MOVIMIENTO_INVENTARIO

Registro inmutable de cada cambio de existencias (RN-09, DD-03). Solo se inserta, nunca se actualiza ni se borra.

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | |
| producto_id | uuid | FK → producto, NOT NULL | |
| tipo | enum `tipo_movimiento` | NOT NULL | ENTRADA, RESERVA, LIBERACION, SALIDA |
| cantidad | integer | NOT NULL, `CHECK (cantidad > 0)` | El tipo indica el sentido; la cantidad siempre es positiva |
| solicitud_id | uuid | FK → solicitud_despacho, NULL | Origen de RESERVA, LIBERACION y SALIDA |
| clave_idempotencia | varchar(64) | NULL, UNIQUE | Origen de una ENTRADA; evita registrarla dos veces (RN-10) |
| nota | text | NULL | Referencia libre, por ejemplo número de guía del proveedor |
| creado_en | timestamptz | NOT NULL, DEFAULT now() | Orden del historial y del dashboard |

Restricciones de tabla:

- `CHECK ((tipo = 'ENTRADA' AND solicitud_id IS NULL AND clave_idempotencia IS NOT NULL) OR (tipo <> 'ENTRADA' AND solicitud_id IS NOT NULL))`: cada movimiento tiene exactamente un origen.
- Índice único parcial `UNIQUE (solicitud_id, producto_id, tipo) WHERE solicitud_id IS NOT NULL`: **RN-10 escrita en SQL**. No pueden existir dos `SALIDA` (ni dos `RESERVA`, ni dos `LIBERACION`) de la misma solicitud y el mismo producto. Es la última red de seguridad contra un despacho duplicado; la primera es la verificación de estado dentro de la transacción ([ADR-0003](../adr/0003-consistencia-del-inventario.md)).
- Índice `(producto_id, creado_en DESC)` para el historial por producto (RF-04) e índice `(creado_en DESC)` para los últimos movimientos del dashboard.

Las entradas no tienen tabla propia: una entrada es un movimiento `ENTRADA`. Una tabla aparte solo duplicaría producto, cantidad y fecha (KISS).

### SOLICITUD_DESPACHO

Pedido de mercancía con su ciclo de vida.

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | |
| codigo | varchar(20) | NOT NULL, UNIQUE | Número legible para el operador, generado con una secuencia |
| estado | enum `estado_solicitud` | NOT NULL, DEFAULT 'BORRADOR' | DD-02 |
| solicitante | varchar(120) | NOT NULL | Quién pidió, sin crear usuarios (fuera de alcance) |
| observaciones | text | NULL | Destino o comentarios |
| creado_en | timestamptz | NOT NULL | |
| actualizado_en | timestamptz | NOT NULL | |

Índice sobre `estado` para el filtro de RF-09 y los contadores del dashboard.

### DETALLE_SOLICITUD

Un renglón de la solicitud. Entidad débil que rompe la relación muchos a muchos entre solicitud y producto.

Cardinalidad: una solicitud tiene **cero o más** renglones. Un borrador puede guardarse vacío y completarse después; el mínimo de un renglón se exige al **confirmar** (error `SolicitudSinRenglones`, CU-05), y lo controla el dominio, no la base.

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | |
| solicitud_id | uuid | FK → solicitud_despacho, NOT NULL, ON DELETE CASCADE | |
| producto_id | uuid | FK → producto, NOT NULL | |
| cantidad | integer | NOT NULL, `CHECK (cantidad > 0)` | Enteras y positivas |

Restricción: `UNIQUE (solicitud_id, producto_id)`, un producto una sola vez por solicitud, para no sumar mal al reservar.

### HISTORIAL_ESTADO_SOLICITUD

Cada cambio de estado de una solicitud (RF-10). Solo inserción.

| Columna | Tipo | Restricción | Motivo |
| --- | --- | --- | --- |
| id | uuid | PK | |
| solicitud_id | uuid | FK → solicitud_despacho, NOT NULL | |
| estado_anterior | enum `estado_solicitud` | NULL | Nulo en la fila de creación |
| estado_nuevo | enum `estado_solicitud` | NOT NULL | |
| creado_en | timestamptz | NOT NULL, DEFAULT now() | |

## Preparado para varios almacenes (no implementado)

Por YAGNI no se crea la tabla `ALMACEN`, pero el cambio sería acotado:

1. Crear `almacen (id, codigo, nombre)` y un almacén por defecto.
2. Agregar `almacen_id` a `existencia` (UNIQUE pasa a `(producto_id, almacen_id)`), a `movimiento_inventario` y a `detalle_solicitud`.
3. Una migración asigna el almacén por defecto a los datos existentes.

`PRODUCTO`, `SOLICITUD_DESPACHO` y la máquina de estados no cambian. Esta es la base de la respuesta a la pregunta 08 del cuestionario.
