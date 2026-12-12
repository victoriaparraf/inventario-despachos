# Diagrama de estados de la solicitud

Una solicitud tiene cuatro estados y cuatro transiciones permitidas. Cancelada y Despachada son finales. Cualquier otra transición se rechaza con **409 Conflict** (decisión DD-02 del [README](../../README.md#dd-02-estados-y-transiciones-de-la-solicitud)).

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Borrador : crear (RF-05)
    Borrador --> Borrador : editar renglones
    Borrador --> Confirmada : confirmar / reserva todo o nada (RN-03, RN-07)
    Borrador --> Cancelada : cancelar / sin efecto en inventario (RN-02)
    Confirmada --> Cancelada : cancelar / libera lo reservado (RN-04)
    Confirmada --> Despachada : despachar / baja físico y reservado (RN-05)
    Cancelada --> [*]
    Despachada --> [*]
```

## Transiciones y su efecto

| Desde | Acción | Hacia | Efecto en inventario | Movimientos | Regla |
| --- | --- | --- | --- | --- | --- |
| (nueva) | crear | Borrador | Ninguno | Ninguno | RF-05, RN-02 |
| Borrador | editar | Borrador | Ninguno | Ninguno | RN-02 |
| Borrador | confirmar | Confirmada | `reservado += cantidad` en cada renglón, o nada si alguno no alcanza | `RESERVA` por renglón | RN-03, RN-07, RN-08 |
| Borrador | cancelar | Cancelada | Ninguno | Ninguno | RN-02 |
| Confirmada | cancelar | Cancelada | `reservado -= cantidad` | `LIBERACION` por renglón | RN-04 |
| Confirmada | despachar | Despachada | `fisico -= cantidad` y `reservado -= cantidad` | `SALIDA` por renglón | RN-05 |

Cada transición también inserta una fila en `historial_estado_solicitud` (RF-10).

## Transiciones descartadas

| Transición | Por qué no |
| --- | --- |
| Borrador → Despachada | Saltaría la reserva y dejaría salir mercancía sin verificar disponibilidad |
| Confirmada → Borrador | Obliga a recalcular reservas en caliente; para cambiar una confirmada se cancela y se crea otra |
| Cancelada → cualquier estado | Reactivar abre caminos que el enunciado no pide |
| Despachada → cualquier estado | Lo prohíbe RN-06 |
| Editar una Confirmada | Mismo motivo que Confirmada → Borrador |

## Dónde vive esta regla en el código

La tabla de transiciones permitidas se define **en un solo lugar**, dentro de la entidad de dominio `Solicitud`. Si en la revisión técnica piden un estado nuevo (por ejemplo «En preparación»), el cambio se concentra ahí, en el enum de estados y en una migración.
