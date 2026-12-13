# Cuestionario de dominio

Respuestas a las ocho preguntas de la sección 7 del enunciado. Cada respuesta indica **dónde está implementada** la decisión y **qué prueba la demuestra**, para que se pueda verificar en el código. Los códigos RF, RN y D están definidos en [requisitos.md](requisitos.md).

Rutas de código relativas a `backend/src/`; rutas de pruebas relativas a `backend/test/`.

---

## 01. ¿Cuáles son las entidades principales del dominio y qué responsabilidades tiene cada una?

Distingo dos niveles: las **entidades de dominio**, que contienen reglas, y las **tablas**, que guardan datos. No todas las tablas necesitan una clase de dominio: solo la tienen los conceptos con comportamiento propio.

**Entidades de dominio (con reglas)**

| Entidad | Archivo | Responsabilidad |
| --- | --- | --- |
| `Existencia` | `inventario/dominio/entidades/existencia.ts` | Cuánto hay de un producto. Guarda físico y reservado, calcula el disponible y es la única que los modifica: `recibir`, `reservar`, `liberar` y `despachar`. `reservar` rechaza cualquier cantidad mayor que el disponible (RN-01, RN-07) |
| `Solicitud` | `solicitudes/dominio/entidades/solicitud.ts` | El pedido y su ciclo de vida. Contiene la tabla `TRANSICIONES` (único lugar donde se definen los cambios de estado permitidos), valida los renglones (cantidades enteras positivas, sin productos repetidos) y solo permite editar en Borrador |

Los atributos de ambas son privados y se leen con `getFisico()`, `getEstado()`, etc. Así nadie fuera de la clase puede asignar `reservado = 50` y saltarse la regla.

**Conceptos sin clase de dominio**

| Concepto | Tabla | Por qué no necesita clase |
| --- | --- | --- |
| Producto | `producto` | Solo se consulta (código, nombre, descripción); no tiene reglas |
| Renglón de solicitud | `detalle_solicitud` | Vive dentro de `Solicitud` como su lista de detalles |
| Movimiento de inventario | `movimiento_inventario` | Registro inmutable que el servicio inserta como consecuencia de una operación (RN-09) |
| Historial de estados | `historial_estado_solicitud` | Igual: solo se inserta, nunca se modifica (RF-10) |

`Producto` y `Existencia` están separados a propósito: el producto describe *qué* es la mercancía y casi no cambia; la existencia describe *cuánto hay* y cambia en cada operación. Separarlos permite bloquear solo la fila de cantidades al reservar y prepara el modelo para varios almacenes (pregunta 08).

---

## 02. ¿Qué reglas de negocio considera invariantes del sistema?

Considero invariantes las reglas que deben cumplirse **en todo momento**, después de cualquier operación, sin importar cuál se ejecute ni si falla o se repite. Son cinco:

1. **El disponible nunca es negativo (RN-01).** Para cada producto se cumple siempre `0 ≤ reservado ≤ físico`.
2. **Solo las solicitudes confirmadas comprometen existencias (RN-02 y RN-03).** El reservado de un producto es siempre igual a la suma de las cantidades de ese producto en sus solicitudes confirmadas. Un borrador, una cancelada o una despachada no reservan nada.
3. **Una solicitud despachada no cambia (RN-06).** Despachada es un estado final, igual que Cancelada (D-15), y una solicitud solo cambia de estado por las transiciones permitidas (DD-02).
4. **Todo cambio en las existencias queda registrado (RN-09).** No hay variación de físico o reservado sin su movimiento de inventario, con tipo, cantidad, fecha y origen.
5. **Una misma operación no genera movimientos duplicados (RN-10).** Para una solicitud y un producto existe como máximo una `RESERVA`, una `LIBERACION` y una `SALIDA`, y cada entrada de mercancía se registra una sola vez.

Las demás reglas (RN-04, RN-05, RN-07 y RN-08) no las considero invariantes sino reglas de operación: dicen qué hace cada operación o cuándo se permite, y existen precisamente para que los cinco invariantes se mantengan.

Por eso los invariantes se protegen dos veces: en las entidades de dominio (`Existencia` y `Solicitud`) y con restricciones de PostgreSQL (`CHECK (reservado <= fisico)`, índice único de movimientos por solicitud, producto y tipo, y `UNIQUE` de la clave de idempotencia). La prueba `esquema.e2e-spec.ts` intenta romperlas con SQL directo y comprueba que la base lo rechaza.

---

## 03. ¿Dónde deben residir las reglas de negocio y por qué?

**En la capa de dominio del backend**, dentro de las entidades: las transiciones de estado en `Solicitud` y la aritmética de existencias en `Existencia`. Los invariantes críticos se repiten además como restricciones en la base de datos.

Por qué:

- **En el dominio**, porque así cada regla está en un solo lugar, no depende de NestJS ni de TypeORM y se prueba sin base de datos. Los servicios de aplicación solo coordinan (transacción, bloqueos, guardar) y los controladores solo validan la forma de la entrada.
- **En la base de datos también**, como última defensa: si un error de programación se saltara la regla, un `CHECK` como `reservado <= fisico` rechaza la escritura.
- **No en el frontend**, porque cualquiera puede llamar a la API directamente. La interfaz solo refleja las reglas (por ejemplo, oculta "Despachar" en un borrador) para dar respuesta rápida; quien decide es el backend.

---

## 04. ¿Las existencias disponibles deben almacenarse en la base de datos o calcularse dinámicamente? Justifique.

**Se guardan físico y reservado; el disponible se calcula** como `físico − reservado` (decisión DD-01, [ADR-0002](adr/0002-persistencia-de-datos.md)).

Implementación: la tabla `existencia` tiene las columnas `fisico` y `reservado`; `Existencia.getDisponible()` calcula el disponible, y las respuestas de la API lo incluyen ya calculado.

Por qué no guardar también el disponible:

- Es un dato derivado. Si se guardaran los tres, una actualización a medias podría dejarlos en desacuerdo, y habría que decidir cuál de los tres es el correcto.
- Con dos números, la regla "disponible ≥ 0" se expresa directamente como `CHECK (reservado <= fisico)`.
- Calcularlo es una resta sobre la misma fila: no tiene costo.

Por qué no calcular todo sumando la tabla de movimientos en cada consulta:

- Cada lectura tendría que recorrer el historial completo del producto, que crece sin límite.
- No hay una fila concreta que bloquear cuando dos operadores compiten por el mismo producto; habría que bloquear todos los movimientos o la tabla entera.
- No se pueden expresar los invariantes con un `CHECK` simple.

Lo que se gana de los movimientos sin usarlos como saldo: como cada cambio deja un movimiento en la misma transacción, el saldo se puede **auditar** sumando el historial. Los cuatro tipos (`ENTRADA`, `RESERVA`, `LIBERACION`, `SALIDA`) permiten reconstruir tanto el físico como el reservado.

---

## 05. ¿Cómo garantizaría la consistencia del inventario ante operaciones concurrentes?

Con **bloqueo pesimista de filas dentro de una transacción**, más las restricciones de la base como red de seguridad ([ADR-0003](adr/0003-consistencia-del-inventario.md)).

Cada operación que toca inventario sigue seis pasos, numerados en comentarios en `solicitudes/aplicacion/servicios/comandos/confirmar-solicitud.service.ts`:

1. Bloquear la fila de la solicitud (`SELECT … FOR UPDATE`).
2. Validar en el dominio que la transición es válida desde el estado leído.
3. Bloquear las filas de `existencia` de sus productos, **ordenadas por `producto_id`** (`bloquearExistencias` en `solicitudes/aplicacion/servicios/bloqueos.ts`).
4. Comprobar en el dominio que todo alcanza. Si un producto no alcanza, se lanza `InventarioInsuficiente` con la lista completa de faltantes.
5. Escribir existencias, movimientos, nuevo estado e historial.
6. `COMMIT`, que suelta los bloqueos. Ante cualquier error, `ROLLBACK`.

Qué ocurre con dos operadores que confirman a la vez 7 unidades de un producto con disponible 10: el primero bloquea la fila; el segundo **espera** en el paso 3. Cuando el primero hace COMMIT, el segundo lee el valor ya actualizado (disponible 3), ve que no alcanza y recibe 409. No hay ventana entre leer y escribir.

Detalles que importan:

- **Orden de bloqueo por `producto_id`**: evita interbloqueos cuando dos solicitudes tienen los mismos productos en distinto orden. Si aun así ocurriera uno, PostgreSQL lo detecta y el filtro de errores responde 409 (código `40P01`).
- **Una transacción por caso de uso**: la clase `Transacciones` (`comun/infraestructura/database/transacciones.ts`) abre la transacción y hace que todos los repositorios llamados dentro la compartan, sin que las interfaces del dominio dependan de TypeORM.
- **Descartados**: validar sin transacción (es justo el error del enunciado), bloqueo optimista y SERIALIZABLE (obligan a reintentar justo en los productos más disputados) y una cola única (serializa también productos distintos e introduce infraestructura innecesaria).

Pruebas: `concurrencia.e2e-spec.ts` lanza dos confirmaciones simultáneas de 7 sobre un disponible de 10 y comprueba un 200, un 409, reservado final 7 y un solo movimiento `RESERVA`. También prueba dos despachos simultáneos y el caso de productos en orden inverso. Se verificó que la prueba **sí detecta el fallo**: al quitar temporalmente el `FOR UPDATE`, ambas solicitudes se confirmaban y la prueba fallaba. Para reproducirlo a mano sin Jest: `backend/scripts/demo-concurrencia.sh`.

---

## 06. ¿Qué ocurre si una operación falla después de haber reservado algunos productos, pero antes de finalizar la solicitud?

**No queda nada reservado.** Toda la operación ocurre dentro de una sola transacción, así que cualquier fallo provoca un `ROLLBACK` que deshace las reservas parciales, los movimientos y el cambio de estado. La solicitud sigue en Borrador, como si nada hubiera pasado.

Escenarios:

| Fallo | Qué pasa |
| --- | --- |
| Un producto no alcanza | Se detecta **antes** de escribir (paso 4): se revisan todos los renglones y se lanza `InventarioInsuficiente`. Nada se toca y la respuesta es 409 con la lista de faltantes (RN-07) |
| Error al escribir el tercer renglón (bug, restricción violada) | La excepción sale de `transacciones.ejecutar`, TypeORM hace `ROLLBACK` y las dos reservas previas desaparecen |
| Se cae el proceso o la conexión a mitad de la transacción | PostgreSQL descarta automáticamente toda transacción sin COMMIT |
| Falla la red **después** del COMMIT y el cliente reintenta | La confirmación ya ocurrió; el reintento lee estado Confirmada y recibe 409 sin crear movimientos (pregunta 07) |

Por qué no hace falta código de compensación: el todo o nada lo da la atomicidad de la base, no lógica propia que "deshaga" reservas. Eso es más simple y no puede fallar a medias.

Prueba: en `solicitudes-transiciones.e2e-spec.ts`, el caso "si un producto no alcanza responde 409 con los faltantes y no reserva NINGUNO" crea una solicitud con un producto que alcanza y otro que no, y comprueba que ninguno de los dos queda reservado.

---

## 07. ¿Cómo evitaría que una misma solicitud sea despachada dos veces?

Con tres capas de protección, de la más débil a la más fuerte:

1. **Interfaz**: los botones se deshabilitan mientras la petición está en curso y "Despachar" desaparece cuando la solicitud ya está despachada. Mejora la experiencia, pero no protege: la API se puede llamar directamente.
2. **Estado verificado con la fila bloqueada** (protección principal): `DespacharSolicitudService` bloquea la solicitud antes de leer su estado. Si llegan dos despachos a la vez, el segundo espera; cuando entra, lee Despachada, `Solicitud.despachar()` lanza `TransicionInvalida` y la API responde **409** sin tocar el inventario.
3. **Base de datos** (red de seguridad): el índice único parcial `(solicitud_id, producto_id, tipo)` en `movimiento_inventario` impide que existan dos `SALIDA` de la misma solicitud y producto, aunque un error de código se saltara la verificación de estado.

Se responde 409 y no 200 (decisión D-16) para que el operador sepa que la operación ya había ocurrido, en lugar de ocultarlo.

Para las **entradas de mercancía**, que no tienen estado previo que comprobar, se usa otra técnica: el frontend genera una clave de idempotencia al abrir el formulario y la envía en la cabecera `Idempotency-Key`. Si la misma clave llega dos veces (por un reintento de red), el backend devuelve la entrada original con 200 y no suma de nuevo (D-17, `registrar-entrada.service.ts`).

Pruebas:
- `solicitudes-transiciones.e2e-spec.ts`: "despachar otra vez responde 409 y el físico no vuelve a bajar" (prueba obligatoria).
- `concurrencia.e2e-spec.ts`: "dos despachos simultáneos de la misma solicitud: solo uno tiene efecto".
- `esquema.e2e-spec.ts`: insertar a mano una segunda `SALIDA` es rechazado por PostgreSQL.

---

## 08. ¿Qué decisiones de diseño facilitarían incorporar múltiples almacenes en el futuro?

No se implementaron almacenes (YAGNI), pero el diseño lo deja preparado:

- **Existencia separada de Producto.** Las cantidades están en `existencia`, no en `producto`. Para varios almacenes basta agregar `almacen_id` a `existencia` y cambiar su `UNIQUE (producto_id)` por `UNIQUE (producto_id, almacen_id)`. `Producto` no cambia.
- **Toda la aritmética está en `Existencia`.** La clase representaría "cuánto hay de un producto en un almacén" sin cambiar sus métodos ni sus reglas.
- **Movimientos con origen explícito.** Agregar `almacen_id` a `movimiento_inventario` mantiene la trazabilidad por almacén. Una transferencia entre almacenes sería un nuevo tipo de movimiento, sin rediseñar la tabla.
- **El bloqueo ya es por fila de existencia.** Con almacenes pasaría a ser por `(producto, almacén)`, lo que incluso reduce la espera: dos operadores que piden el mismo producto en almacenes distintos dejarían de bloquearse entre sí.
- **Módulos por funcionalidad.** Un módulo nuevo `almacenes` se agrega junto a `inventario` y `solicitudes` sin reorganizar el proyecto.
- **Migraciones versionadas.** El cambio de esquema sería una migración más, que asigna un almacén por defecto a los datos existentes.

Pasos concretos, descritos en [entidad-relacion.md](diagramas/entidad-relacion.md#preparado-para-varios-almacenes-no-implementado):

1. Crear la tabla `almacen (id, codigo, nombre)` y un almacén por defecto.
2. Agregar `almacen_id` a `existencia`, `movimiento_inventario` y `detalle_solicitud`.
3. Migrar los datos existentes al almacén por defecto.

`SolicitudDespacho` y la máquina de estados no cambian. La decisión abierta sería si una solicitud puede tomar mercancía de varios almacenes (el almacén va en cada renglón) o de uno solo (va en la solicitud); el modelo propuesto admite ambas.
