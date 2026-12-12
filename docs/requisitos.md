# Requisitos

Este documento traduce el enunciado a requerimientos con código (RF, RN), reglas adicionales interpretadas, actores, casos de uso e historias de usuario. Los códigos se citan en los diagramas, los ADR y las pruebas, para que cada pieza se pueda rastrear hasta el enunciado.

## Requerimientos funcionales

| Código | Módulo | El sistema permitirá… |
| --- | --- | --- |
| RF-01 | Inventario | Consultar productos y buscarlos por nombre o código |
| RF-02 | Inventario | Ver por producto las existencias físicas, reservadas y disponibles |
| RF-03 | Inventario | Registrar entradas de mercancía |
| RF-04 | Inventario | Consultar el historial de movimientos de un producto |
| RF-05 | Solicitudes | Crear una solicitud de despacho con uno o varios productos y sus cantidades |
| RF-06 | Solicitudes | Confirmar una solicitud |
| RF-07 | Solicitudes | Cancelar una solicitud |
| RF-08 | Solicitudes | Despachar una solicitud |
| RF-09 | Solicitudes | Listar solicitudes y filtrarlas por estado |
| RF-10 | Solicitudes | Ver el historial de cambios de estado de una solicitud |
| RF-11 | Estados | Manejar los estados Borrador, Confirmada, Cancelada y Despachada con transiciones definidas y justificadas |
| RF-12 | Dashboard | Mostrar total de productos, solicitudes pendientes de despacho, solicitudes despachadas, productos sin disponibilidad y últimos movimientos |

## Reglas de negocio

| Código | Regla | Qué significa en la práctica |
| --- | --- | --- |
| RN-01 | El disponible nunca es negativo | Invariante principal; se protege en el dominio y en la base de datos |
| RN-02 | Borrador no compromete existencias | Crear o editar un borrador no toca el inventario |
| RN-03 | Confirmar reserva la mercancía | Sube reservado, baja disponible |
| RN-04 | Cancelar una confirmada libera la reserva | Baja reservado, sube disponible |
| RN-05 | Despachar descuenta físico y libera reserva | Bajan físico y reservado; el disponible no cambia |
| RN-06 | Despachada es final | No se edita ni se cancela |
| RN-07 | No se confirma sin disponibilidad suficiente | Todo o nada: si falla un producto, falla la solicitud |
| RN-08 | Reservas simultáneas no rompen la consistencia | El problema de concurrencia del enunciado |
| RN-09 | Toda operación sobre inventario es trazable | Cada cambio deja un movimiento con fecha, tipo, cantidad y origen |
| RN-10 | Una operación repetida no duplica movimientos | Doble clic, reintento de red u otra persona pulsando lo mismo |

## Reglas adicionales interpretadas

La sección 4 del enunciado pide que *«cualquier regla adicional o situación no contemplada»* sea interpretada, documentada y justificada. Estas son las situaciones que el enunciado deja abiertas y cómo se resolvieron.

| # | Situación | Decisión | Por qué |
| --- | --- | --- | --- |
| D-01 | ¿Se edita una solicitud confirmada? | No. Para cambiarla se cancela y se crea otra | Editar una confirmada obliga a recalcular reservas en caliente, justo donde nace la inconsistencia del problema. Cancelar y crear deja todo trazado |
| D-02 | ¿Despacho parcial? | No. Se despacha la solicitud completa | El enunciado habla de «despachar solicitudes», no renglones. RN-05 descuenta «las existencias correspondientes» a la solicitud |
| D-03 | ¿Se borra un borrador? | No. Se cancela | Borrar elimina historia (RN-09) y el enunciado pide historial de cambios |
| D-04 | ¿Se corrige una entrada mal cargada? | No se edita ni se borra. Corregirla queda como mejora (movimiento de ajuste) | Los movimientos son inmutables por RN-09. Un ajuste no es parte del enunciado |
| D-05 | ¿Salidas por merma o daño? | Fuera de alcance; se documenta como mejora | Ningún RF lo pide (YAGNI) |
| D-06 | ¿Qué datos tiene un producto? | Código (único), nombre y descripción opcional | RF-01 solo busca por nombre o código. Precio, categoría o unidad no intervienen en ninguna regla |
| D-07 | ¿Cantidades enteras o decimales? | Enteras y mayores que cero | Una distribuidora despacha unidades, y los flotantes son aproximados: no se comparan bien con igualdad |
| D-08 | ¿Quién crea los productos? | Se cargan con datos de prueba (seed). Un alta simple es opcional si sobra tiempo | No hay RF de alta de productos y el enunciado sí pide datos de prueba |
| D-09 | «Pendientes de despacho» en el dashboard | Solo solicitudes **confirmadas** | Pendiente de despacho es lo que ya tiene mercancía reservada. Un borrador no compromete nada (RN-02) |
| D-10 | ¿Cuántos «últimos movimientos»? | Los 10 más recientes | Suficiente para una vista de resumen y fácil de cambiar |
| D-11 | ¿Quién hizo la solicitud, sin login? | Campos de texto: solicitante y observaciones | Da contexto al historial sin crear usuarios, que están fuera de alcance |
| D-12 | ¿Mismo producto en dos renglones? | No. Un producto aparece una sola vez por solicitud | Evita sumar mal al reservar; se protege con `UNIQUE (solicitud_id, producto_id)` |
| D-13 | ¿Qué es una «operación repetida»? | Doble clic, reintento de red y dos personas pulsando lo mismo | RN-10 no distingue; hay que cubrir los tres casos |
| D-14 | Confirmar con un producto sin disponibilidad | Se rechaza **toda** la solicitud y no se reserva nada | RN-07 lo dice: «si alguno de sus productos» no alcanza |
| D-15 | ¿Una solicitud cancelada se reactiva? | No. Cancelada y despachada son estados finales | Simplifica la máquina de estados; para retomarla se crea otra |
| D-16 | ¿Qué responde la API ante una transición repetida? | **409 Conflict** con el estado actual en el mensaje, sin tocar el inventario | El cliente sabe que la operación ya ocurrió y no se generan movimientos. Es explícito y fácil de probar |
| D-17 | ¿Cómo se evita duplicar una entrada de mercancía? | Cada envío del formulario lleva una clave de idempotencia; si llega repetida, se devuelve la entrada original | Una entrada no tiene estado previo que comprobar, a diferencia de una solicitud |

## Requerimientos no funcionales

| Código | Requerimiento | Dónde se resuelve |
| --- | --- | --- |
| RNF-01 | Integridad y consistencia ante concurrencia | [ADR-0003](adr/0003-consistencia-del-inventario.md) |
| RNF-02 | Separación de responsabilidades, SOLID, KISS, DRY, YAGNI | [ADR-0001](adr/0001-arquitectura-general.md) |
| RNF-03 | Errores de dominio con códigos HTTP correctos | [Arquitectura](diagramas/arquitectura.md) |
| RNF-04 | Validación en cliente y en servidor | [ADR-0001](adr/0001-arquitectura-general.md) |
| RNF-05 | Frontend moderno y responsive | Next.js + Tailwind CSS |
| RNF-06 | API REST, base relacional, variables de entorno | [ADR-0002](adr/0002-persistencia-de-datos.md) |
| RNF-07 | Endpoints documentados, Git y datos de prueba | Swagger, historial de commits y seed |
| RNF-08 | Extensible a varios almacenes | [ADR-0002](adr/0002-persistencia-de-datos.md) |

Fuera de alcance según el enunciado: autenticación, administración de usuarios y despliegue en la nube.

## Actores

No hay autenticación, así que en el sistema todos usan las mismas pantallas. Los actores sirven para entender quién necesita qué, no para crear roles.

| Actor | Origen | Qué hace |
| --- | --- | --- |
| Operador | Enunciado | Crea solicitudes de despacho, las confirma o las cancela |
| Encargado de almacén | Supuesto | Registra entradas de mercancía y marca solicitudes como despachadas |
| Supervisor | Supuesto | Revisa el dashboard y los historiales |

El enunciado solo nombra a los operadores. Los otros dos salen de separar quién pide la mercancía, quién la mueve físicamente y quién mira los indicadores.

## Casos de uso e historias de usuario

| CU | Actor | Historia de usuario | Cubre |
| --- | --- | --- | --- |
| CU-01 Buscar productos | Operador | Como operador, quiero buscar un producto por nombre o código para saber si puedo pedirlo | RF-01, RF-02 |
| CU-02 Registrar entrada | Encargado | Como encargado, quiero registrar la mercancía que llega para que el inventario físico sea real | RF-03, RN-09, RN-10 |
| CU-03 Ver movimientos | Supervisor | Como supervisor, quiero ver el historial de movimientos de un producto para auditar qué pasó con él | RF-04, RN-09 |
| CU-04 Crear solicitud | Operador | Como operador, quiero armar una solicitud en borrador con varios productos para prepararla sin comprometer existencias | RF-05, RN-02 |
| CU-05 Confirmar solicitud | Operador | Como operador, quiero confirmar la solicitud para reservar la mercancía y que nadie más la tome | RF-06, RN-03, RN-07, RN-08, RN-10 |
| CU-06 Cancelar solicitud | Operador | Como operador, quiero cancelar una solicitud para liberar lo reservado | RF-07, RN-04, RN-06 |
| CU-07 Despachar solicitud | Encargado | Como encargado, quiero marcar la solicitud como despachada para descontar lo que salió del almacén | RF-08, RN-05, RN-06, RN-10 |
| CU-08 Consultar solicitudes | Operador, Supervisor | Como operador, quiero filtrar solicitudes por estado y ver su historial para darles seguimiento | RF-09, RF-10 |
| CU-09 Ver dashboard | Supervisor | Como supervisor, quiero ver los indicadores clave en una pantalla para saber cómo va la operación | RF-12 |

## Criterios de aceptación

Formato *Dado / Cuando / Entonces*. Se detallan los casos que cambian inventario; los demás quedan con un criterio principal. Los marcados con **[prueba obligatoria]** corresponden a la sección 9 del enunciado.

### CU-05 Confirmar solicitud

1. **[prueba obligatoria]** Dado un borrador con renglones cuyo disponible alcanza, cuando lo confirmo, entonces la solicitud pasa a Confirmada, el reservado de cada producto sube en la cantidad pedida y se registra un movimiento `RESERVA` por renglón.
2. **[prueba obligatoria]** Dado un borrador donde al menos un producto no tiene disponible suficiente, cuando lo confirmo, entonces recibo **409** con los productos que no alcanzan, la solicitud sigue en Borrador y **ningún** producto queda reservado (RN-07).
3. **[prueba de concurrencia]** Dado un producto con disponible 10 y dos borradores de 7 unidades cada uno, cuando ambos se confirman al mismo tiempo, entonces exactamente uno queda Confirmado, el otro recibe 409, y el reservado final es 7.
4. Dada una solicitud que ya está Confirmada, cuando la confirmo otra vez, entonces recibo 409 y no se crean movimientos nuevos (RN-10).
5. Dado un borrador sin renglones, cuando lo confirmo, entonces recibo 400.

### CU-06 Cancelar solicitud

1. **[prueba obligatoria]** Dada una solicitud Confirmada, cuando la cancelo, entonces pasa a Cancelada, el reservado de cada producto baja en la cantidad del renglón y se registra un movimiento `LIBERACION` por renglón.
2. Dado un Borrador, cuando lo cancelo, entonces pasa a Cancelada sin tocar el inventario (RN-02).
3. Dada una solicitud Despachada, cuando intento cancelarla, entonces recibo 409 y nada cambia (RN-06).
4. Dada una solicitud ya Cancelada, cuando la cancelo otra vez, entonces recibo 409 y no se crean movimientos (RN-10).

### CU-07 Despachar solicitud

1. Dada una solicitud Confirmada, cuando la despacho, entonces pasa a Despachada, el físico y el reservado de cada producto bajan en la cantidad del renglón, el disponible no cambia y se registra un movimiento `SALIDA` por renglón.
2. **[prueba obligatoria]** Dada una solicitud ya Despachada, cuando la despacho otra vez, entonces recibo 409 y el físico no vuelve a bajar.
3. Dados dos pedidos de despacho simultáneos de la misma solicitud, entonces solo uno tiene efecto.
4. Dado un Borrador, cuando intento despacharlo, entonces recibo 409 (DD-02).

### Resto de casos de uso

| CU | Criterio principal |
| --- | --- |
| CU-01 | La búsqueda por parte del nombre o del código devuelve los productos con físico, reservado y disponible |
| CU-02 | Una entrada con cantidad entera mayor que 0 sube el físico y deja un movimiento `ENTRADA`; si la misma clave de idempotencia llega dos veces, el físico sube una sola vez (RN-10) |
| CU-03 | El historial de un producto lista sus movimientos del más reciente al más antiguo, con tipo, cantidad, fecha y origen |
| CU-04 | Un borrador con cantidades enteras mayores que 0 y sin productos repetidos se guarda sin tocar el inventario; un producto repetido da 400 |
| CU-08 | El listado filtra por estado, y el detalle muestra cada cambio de estado con su fecha |
| CU-09 | El dashboard muestra los cinco indicadores de RF-12, con «pendientes» = confirmadas (las que ya tienen mercancía reservada) y los 10 últimos movimientos |
