# ADR-0001: Arquitectura general

- **Estado:** Aceptada
- **Fecha:** 2026-12-12
- **Relacionado con:** RNF-02, RNF-03, RNF-04; secciones 5 y 8 del enunciado

## Contexto

Se necesita una aplicación web interna para inventario y despachos, con frontend responsive, API REST y base relacional. El enunciado pide separación de responsabilidades, SOLID, KISS, DRY y YAGNI, y dice explícitamente que *«la arquitectura seleccionada deberá responder a las necesidades reales del problema, evitando complejidad innecesaria»*.

Condiciones que pesan en la decisión:

- **Tamaño:** tres módulos funcionales (inventario, solicitudes, dashboard) y seis tablas.
- **Tiempo:** 16 horas para código, pruebas y documentación.
- **Riesgo real:** la concurrencia sobre las existencias, no la escala ni la cantidad de usuarios.
- **Revisión en vivo:** habrá que hacer un cambio funcional no previsto, así que las reglas deben estar en un lugar fácil de encontrar.
- **Ejecución:** el evaluador corre el proyecto en su máquina.

## Alternativas consideradas

| Alternativa | Descripción |
| --- | --- |
| A. Monolito modular en capas | Una API NestJS dividida en módulos por funcionalidad; cada módulo con dominio, aplicación e infraestructura (controladores y repositorios). Frontend Next.js aparte |
| B. Arquitectura hexagonal con DDD completo | Puertos y adaptadores, agregados, value objects, CQRS con Mediator, eventos de dominio |
| C. Microservicios | Un servicio de inventario y otro de solicitudes, comunicados por HTTP o mensajería |
| D. Next.js full stack | Rutas API y Server Actions de Next.js como backend, sin NestJS |
| E. MVC plano | Controllers que llaman directamente al ORM, con la lógica en el controller o en el service sin dominio separado |

## Decisión

Se elige **A. Monolito modular en capas**, descrito en dos niveles:

- **Sistema en tres niveles:** frontend Next.js (presentación), backend NestJS (lógica, API REST) y PostgreSQL (datos). El frontend solo consume la API.
- **Backend:** módulos `inventario`, `solicitudes` y `dashboard`, cada uno con tres capas: **dominio** (reglas), **aplicación** (casos de uso) e **infraestructura**, que agrupa la comunicación con el exterior: controladores HTTP de entrada y repositorios de base de datos de salida. Se toma de la arquitectura hexagonal **una sola idea**: el dominio no depende de NestJS ni de TypeORM.
- **Frontend:** páginas por ruta, componentes reutilizables, un único módulo de acceso a la API y tipos con validaciones de formulario. Sin estado global ni reglas de negocio.

Diagramas en [arquitectura.md](../diagramas/arquitectura.md).

## Justificación

- **Responde al riesgo real.** El problema de la prueba es la consistencia bajo concurrencia, y se resuelve con una transacción en una sola base. Un monolito con una base es la forma más simple de tener transacciones ACID. Con microservicios (C), reservar en un servicio y cambiar el estado en otro exigiría transacciones distribuidas o sagas: complejidad que el enunciado pide evitar.
- **Separa lo que cambia por motivos distintos.** El dominio cambia si cambia una regla; la aplicación, si cambia un flujo; la infraestructura, si cambia la API o la base. Eso último no toca las reglas. Eso es responsabilidad única (la S de SOLID) aplicada por capa.
- **Las reglas viven en un solo lugar.** Las transiciones de estado están en la entidad `Solicitud` y la aritmética de existencias en `Existencia`. Para el cambio en vivo de la revisión, se sabe dónde tocar. Con E (MVC plano) las reglas terminan repartidas entre controllers y services.
- **Proporción.** B (hexagonal + DDD completo) es válida para sistemas grandes, pero aquí agregaría interfaces de puertos, mappers y buses de comandos para tres módulos. Consume horas que deben ir a concurrencia, pruebas y documentación. Es la sobreingeniería que el enunciado desaconseja (KISS, YAGNI).
- **Frontend separado.** D mezclaría UI y API en el mismo proceso. Separar Next.js de NestJS permite probar la API por sí sola con Supertest y documentada con Swagger, que el enunciado pide.
- **Frontend delgado.** Las reglas viven en el backend; el frontend solo las refleja. Concentrar las llamadas HTTP en un módulo (`lib/api`) hace que un cambio de ruta se toque en un solo lugar, y no usar estado global evita una librería que seis pantallas no necesitan.

## Ventajas

- Un solo proceso de backend y una sola base: fácil de levantar con Docker Compose y de depurar.
- Transacciones ACID locales, sin coordinación entre servicios.
- El dominio se prueba sin base de datos (pruebas unitarias rápidas de las transiciones).
- Estructura reconocible para cualquier desarrollador de NestJS.
- Los módulos por funcionalidad permiten crecer (por ejemplo, un módulo `almacenes`) sin reorganizar el proyecto.

## Desventajas

- El backend escala como una sola unidad; no se puede escalar solo el módulo de solicitudes.
- La separación entre módulos depende de la disciplina del equipo: NestJS no impide que un módulo importe el repositorio de otro.
- Mantener el dominio libre de TypeORM implica tener entidades de dominio y entidades de persistencia separadas, con un mapeo sencillo entre ellas.
- Dos aplicaciones (frontend y backend) en vez de una: dos `package.json` y dos contenedores.

## Consecuencias

- Cada caso de uso es un método de un service que abre su propia transacción ([ADR-0003](0003-consistencia-del-inventario.md)).
- Los errores de dominio son clases propias, y un *exception filter* global las traduce a códigos HTTP (400, 404, 409).
- **Validación en dos lugares:** el frontend valida para dar respuesta inmediata al usuario; el backend valida siempre, porque cualquiera puede llamar la API directamente. La del backend es la que manda.
- La comunicación entre módulos se hace por lo que cada módulo exporta, no por acceso directo a tablas de otro módulo. Ejemplo: `inventario` exporta los repositorios de existencias y movimientos, y `solicitudes` los usa para reservar, liberar y despachar dentro de su transacción. Las reglas siguen en la entidad `Existencia` de inventario.
- Las pruebas de la sección 9 son de integración: Supertest contra la API y PostgreSQL real.

## Limitaciones

- No hay autenticación ni autorización (fuera de alcance por enunciado); cualquiera que alcance la API puede ejecutar cualquier acción.
- No hay caché ni colas: suficiente para un sistema interno, pero con mucho tráfico el dashboard calcularía sus indicadores en cada petición.
- No hay eventos de dominio. Si en el futuro otras partes del sistema necesitan reaccionar a un despacho (facturación, notificaciones), habría que introducirlos.
