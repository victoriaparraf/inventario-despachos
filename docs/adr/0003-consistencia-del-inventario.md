# ADR-0003: Consistencia del inventario

- **Estado:** Aceptada
- **Fecha:** 2026-12-12
- **Relacionado con:** RN-01, RN-07, RN-08, RN-10; preguntas 05, 06 y 07 del cuestionario; sección 9 del enunciado

## Contexto

Es el problema central de la prueba. Hoy varios operadores pueden pedir a la vez productos del mismo inventario, y eso genera asignaciones duplicadas y despachos de mercancía que no existe. Hay tres riesgos concretos:

1. **Condición de carrera (RN-08).** Dos operadores confirman a la vez solicitudes del mismo producto. Si ambos leen «disponible 10», ambos reservan 7 y el reservado queda en 14 con físico 10.
2. **Fallo a mitad de camino (RN-07, pregunta 06).** Una solicitud de tres productos reserva dos y falla en el tercero. Quedarían reservas sueltas.
3. **Operación repetida (RN-10, pregunta 07).** Doble clic, reintento de red o dos personas pulsando «Despachar» sobre la misma solicitud. El físico no debe bajar dos veces.

## Alternativas consideradas

| Alternativa | Cómo funciona |
| --- | --- |
| A. Validar en la aplicación sin transacción | Leer disponible, comparar en código, escribir |
| B. Bloqueo optimista | Columna `version` en `existencia`; el UPDATE falla si otro cambió la versión y se reintenta |
| C. UPDATE atómico condicional | `UPDATE existencia SET reservado = reservado + n WHERE producto_id = ? AND fisico - reservado >= n` y revisar filas afectadas |
| D. Bloqueo pesimista de filas | Transacción con `SELECT … FOR UPDATE` sobre la solicitud y las existencias, validar en el dominio, escribir y confirmar |
| E. Aislamiento SERIALIZABLE | Dejar que PostgreSQL detecte conflictos y reintentar las transacciones que fallen |
| F. Cola única de operaciones | Procesar todas las reservas en serie con una cola |

Para la idempotencia:

| Alternativa | Cómo funciona |
| --- | --- |
| I1. Solo deshabilitar el botón en el frontend | Evita el doble clic |
| I2. Verificar el estado dentro de la transacción | Despachar exige estado Confirmada, leído con la fila bloqueada |
| I3. Restricción UNIQUE sobre los movimientos | La base impide dos movimientos del mismo tipo para la misma solicitud y producto |
| I4. Cabecera `Idempotency-Key` en todas las operaciones | Guardar cada clave y su respuesta |

## Decisión

**Consistencia: D, bloqueo pesimista en una transacción única**, con aislamiento READ COMMITTED (el predeterminado de PostgreSQL). Cada operación de solicitud (confirmar, cancelar, despachar) hace, dentro de **una** transacción:

1. Bloquear la solicitud: `SELECT … FROM solicitud_despacho WHERE id = ? FOR UPDATE`.
2. Verificar en el dominio que la transición es válida desde el estado leído.
3. Bloquear las existencias de sus productos **ordenadas por `producto_id`**: `SELECT … FOR UPDATE`.
4. Aplicar la regla en el dominio (por ejemplo, comprobar que cada renglón alcanza; si uno no alcanza, lanzar `InventarioInsuficiente`).
5. Escribir existencias, movimientos, nuevo estado e historial.
6. `COMMIT`. Ante cualquier error, `ROLLBACK` completo.

En TypeORM: `dataSource.transaction(async (manager) => …)` y consultas con `lock: { mode: "pessimistic_write" }`.

**Idempotencia: I1 + I2 + I3, y clave de idempotencia solo para entradas.**

- I2 es la protección principal: la segunda petición de despachar espera al bloqueo de la solicitud, lee estado Despachada y recibe **409** sin tocar nada. Se prefiere 409 a responder 200 como si se hubiera hecho, para que el operador sepa que la operación ya ocurrió.
- I3 es la red de seguridad: índice único parcial `(solicitud_id, producto_id, tipo)` en `movimiento_inventario`.
- I1 mejora la experiencia, pero no protege.
- Las **entradas de mercancía** no tienen estado previo que comprobar, así que llevan una cabecera `Idempotency-Key` generada por el frontend al abrir el formulario. Se guarda en `movimiento_inventario.clave_idempotencia` (UNIQUE); si llega repetida, se devuelve la entrada original.

## Justificación

- **A** es exactamente el error que describe el enunciado: entre leer y escribir hay una ventana en la que otro operador lee el mismo saldo.
- **D frente a C:** C resuelve bien un producto, pero confirmar es todo o nada sobre varios productos y además cambia el estado de la solicitud. Con D se bloquea todo lo que se va a tocar, el dominio decide con datos que nadie más puede cambiar en ese momento, y se puede devolver qué productos no alcanzan. La regla queda en el dominio y no escondida en un `WHERE`.
- **D frente a B y E:** ambas detectan el conflicto **después** y obligan a reintentar. En un sistema donde los operadores compiten justo por los productos de más demanda, los reintentos serían frecuentes y la lógica de reintento es código extra que también hay que probar. D hace esperar unos milisegundos y nunca reintenta.
- **F** serializa todas las operaciones, incluso las de productos distintos, y agrega infraestructura (cola) que el problema no necesita.
- **Bloqueo de la solicitud primero:** convierte las peticiones repetidas sobre la misma solicitud en una fila de espera. La segunda siempre ve el resultado de la primera.
- **Orden por `producto_id`:** si una transacción bloquea P1 y luego P2, y otra P2 y luego P1, se esperarían mutuamente (interbloqueo). Bloquear siempre en el mismo orden lo evita.
- **I4 en todas las operaciones descartado:** las transiciones ya son idempotentes por su estado (I2). Guardar claves y respuestas para todas sería más tablas y más código sin proteger nada adicional (YAGNI). En las entradas sí hace falta, porque no hay estado.

## Ventajas

- Correcto por construcción: dos confirmaciones simultáneas nunca reservan más de lo disponible.
- Todo o nada sin código especial: el `ROLLBACK` deshace reservas parciales (respuesta a la pregunta 06).
- Un despacho repetido no puede descontar dos veces, ni por código (estado) ni por base (UNIQUE) (respuesta a la pregunta 07).
- Fácil de explicar y de demostrar con una prueba de dos peticiones en paralelo.
- Sin reintentos ni infraestructura adicional.

## Desventajas

- Las operaciones sobre el mismo producto se ejecutan una detrás de otra. Con muchísimos operadores sobre un mismo producto habría espera.
- Las transacciones deben ser cortas: nada de llamadas externas ni lógica lenta dentro de ellas.
- Si se olvida el orden de bloqueo en una operación nueva, pueden aparecer interbloqueos. PostgreSQL los detecta y aborta una de las transacciones (que recibiría un error 409 o 500), pero es un riesgo de mantenimiento.
- Depende de que la base soporte bloqueo de filas: no se puede probar con SQLite en memoria.

## Consecuencias

- Toda operación que cambie inventario se implementa como un método de service con su propia transacción, siguiendo los seis pasos de arriba.
- La prueba de concurrencia (sección 9) usa PostgreSQL real en Docker: dos `POST /confirmar` lanzados con `Promise.all` sobre solicitudes que compiten por el mismo producto. Resultado esperado: un 200, un 409, reservado final igual a la cantidad de la que ganó y un solo movimiento `RESERVA`.
- Las otras pruebas obligatorias (confirmar con inventario suficiente, rechazar con insuficiente, liberar al cancelar y despacho duplicado) son los criterios de aceptación de CU-05, CU-06 y CU-07 en [requisitos.md](../requisitos.md#criterios-de-aceptación).
- Se documentará también un procedimiento manual reproducible (por ejemplo, dos `curl` en paralelo) para quien quiera verlo sin correr Jest.

## Limitaciones

- El bloqueo es por fila de producto. Si en el futuro hubiera varios almacenes, el bloqueo pasa a ser por fila de `(producto, almacén)`, lo que incluso reduce la espera.
- No hay tiempo máximo de espera configurado (`lock_timeout`). Si una transacción se colgara, las demás esperarían. Configurarlo es una mejora sencilla.
- La clave de idempotencia de entradas no caduca; con mucho volumen convendría limpiarlas tras un tiempo.
