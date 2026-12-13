# Uso de inteligencia artificial

La sección 10 del enunciado permite usar IA y pide documentar cómo se usó y qué soluciones hubo que corregir o adaptar. Este documento responde a eso.

## Herramienta y forma de trabajo

Usé **Claude (Anthropic)** como asistente de programación, con acceso a la carpeta del repositorio. Lo usé para generar código, pruebas y documentación **a partir de las decisiones y pautas que yo le daba**, y para proponer opciones técnicas que yo evaluaba antes de aceptarlas.

El reparto fue este:

| Yo definí | La IA ejecutó |
| --- | --- |
| El stack completo: TypeScript, NestJS, Next.js, PostgreSQL, TypeORM, Jest + Supertest, Tailwind CSS, Docker Compose y monorepo | La generación del código del backend, el frontend y las pruebas |
| La arquitectura del backend en **tres capas** (dominio, aplicación e infraestructura) | La redacción de los ADR, los diagramas y los requisitos según esas decisiones |
| La estructura de carpetas y las convenciones de código, tomando como referencia un proyecto NestJS propio | La configuración de Docker, migraciones y seed |
| El alcance: qué entraba, qué no y qué documentación sobraba | Propuestas técnicas puntuales, con su justificación, para que yo decidiera |
| El ritmo: un paso pequeño a la vez, con mi revisión y mi commit antes del siguiente | La explicación de qué hizo, cómo y por qué en cada paso |

### Proceso por paso

1. Indicaba el siguiente paso y las restricciones (por ejemplo, "mantener la simplicidad: nada de value objects ni agregados").
2. La IA lo implementaba, ejecutaba las pruebas y explicaba qué había hecho y por qué.
3. Revisaba el resultado, preguntaba lo que no me convencía y pedía cambios.
4. Una vez aprobado el paso, se hacía su commit; no se avanzaba al siguiente sin él.

El historial de Git refleja ese ritmo: cada commit corresponde a un paso revisado (base de datos, esqueleto, validación y errores, esquema, inventario, solicitudes, concurrencia, dashboard, Docker y cada pantalla del frontend).

## Decisiones que impuse sobre las propuestas de la IA

| Propuesta de la IA | Qué decidí | Motivo |
| --- | --- | --- |
| Backend en cuatro capas: presentación (o API), aplicación, dominio e infraestructura | **Tres capas**: dominio, aplicación e infraestructura | La infraestructura agrupa toda la comunicación con el exterior: lo que entra (controladores HTTP) y lo que sale (base de datos). Separar "API" como capa aparte era otra forma de nombrar lo mismo, y la presentación del sistema es el frontend |
| Estructura de carpetas genérica (`http/`, `persistencia/`, `config/` y `database/` sueltas en `src/`) | Reorganizar según **mi convención**: por módulo, `aplicacion/` con `dto/entrada`, `dto/respuesta` y `servicios/comandos` y `servicios/consultas`; `dominio/` con entidades, enums, errores e **interfaces de repositorio**; `infraestructura/` con controlador, DTO validados, repositorio y entidades `typeorm/`. Todo en español | Una estructura que conozco y puedo defender, coherente con los ADR y diagramas, que ya estaban en español |
| Atributos privados con guion bajo y getters de TypeScript (`_fisico`, `get fisico()`) | **Atributos privados y métodos `getFisico()`, `getReservado()`, `getDisponible()`**, aplicado también a `Solicitud` | Mi estilo habitual; mismo encapsulamiento con una convención explícita |
| Documentación de apoyo: diagrama de casos de uso, diagrama de secuencia, secciones de supuestos y de entrega, alternativas descartadas en la tabla del stack | **Eliminarla**; solo se entrega lo que pide el enunciado | No mostrar más de lo que se pide. Sí mantuve las reglas adicionales interpretadas (D-01 a D-17), porque la sección 4 exige documentarlas |
| Patrones de DDD (value objects por campo, agregados) | **Fuera.** Reglas como métodos de dos entidades simples (`Existencia` y `Solicitud`) | El enunciado pide evitar complejidad innecesaria (KISS, YAGNI) |

También cuestioné decisiones que, tras evaluarlas, se mantuvieron:

- **El nombre `Existencia` en lugar de `Producto`** para la entidad con las cantidades. Se mantuvo porque separa *qué* es la mercancía de *cuánto* hay: al reservar se bloquea solo la fila de cantidades y el modelo queda preparado para varios almacenes.
- **El módulo `salud`** (`GET /api/v1/salud`), que el enunciado no pide. Se mantuvo porque es el healthcheck que usa Docker Compose para arrancar la API y el frontend en orden.

## Errores detectados y corregidos en el código generado

Durante la verificación de cada paso aparecieron fallos o resultados que no servían tal como salieron. Son los que conviene vigilar al trabajar con IA:

| Problema | Corrección |
| --- | --- |
| El generador de NestJS 12 crea por defecto proyectos ESM con **Vitest**, no Jest, e incluye un paquete de telemetría externa (`@nestjs/observe`) y un script de despliegue a Nest Cloud | Proyecto generado en CommonJS con Jest, como define el stack; se eliminaron la telemetría y el script |
| La migración generada por TypeORM **creaba dos veces** el tipo `estado_solicitud` (lo usan dos tablas), así que habría fallado al aplicarse | Migración corregida y reordenada a mano; se comprobó que `migration:generate` no detecta diferencias y que se puede revertir y volver a aplicar |
| Los ids dependían de la extensión `uuid-ossp` | Cambiados a `gen_random_uuid()`, incluida en PostgreSQL, sin extensiones adicionales |
| **La prueba de concurrencia pasaba aunque no hubiera bloqueo**: las dos peticiones nunca llegaban a coincidir porque las conexiones a la base no estaban abiertas de antemano | Se verificó quitando temporalmente el `FOR UPDATE` (la prueba debía fallar y no fallaba). Se corrigió abriendo las conexiones antes de lanzar las peticiones; ahora sin el bloqueo la prueba falla y con él pasa |
| Las pruebas e2e usaban la base de desarrollo: un fallo a mitad dejaba datos basura y los datos manuales podían alterar los resultados | Base separada `inventario_pruebas`, que se recrea y migra al inicio de cada ejecución |
| La imagen Docker del frontend no compilaba sobre Alpine (Tailwind no cargaba `lightningcss`) | Imagen base Debian slim, documentada en el Dockerfile |
| Detalles de interfaz: un disponible normal resaltado como alerta, tarjetas que se salían de la pantalla en móvil, errores de validación mostrados dos veces | Corregidos tras revisar las pantallas en escritorio y móvil |

## Cómo verifiqué el cumplimiento de las reglas de negocio

No di por buena ninguna regla porque el código "pareciera" correcto:

- **Cada regla tiene una prueba identificable.** Las pruebas obligatorias de la sección 9 están marcadas como `[obligatoria]` en `backend/test/solicitudes-transiciones.e2e-spec.ts`, y la de concurrencia como `[concurrencia]` en `backend/test/concurrencia.e2e-spec.ts`. Corren contra PostgreSQL real, porque una base en memoria no bloquea filas.
- **Las restricciones de la base se prueban intentando romperlas** con SQL directo (`backend/test/esquema.e2e-spec.ts`): disponible negativo, dos `SALIDA` de la misma solicitud, producto repetido en una solicitud, entre otras.
- **La prueba de concurrencia se validó en negativo**, como se explica arriba: una prueba que pasa también sin la protección no demuestra nada.
- **Procedimiento manual reproducible** (`backend/scripts/demo-concurrencia.sh`) para ver el comportamiento sin Jest.
- **Trazabilidad entre documentos y código.** Los códigos RF, RN y D de [requisitos.md](requisitos.md) aparecen en los comentarios, las pruebas y los ADR, de modo que cada regla se puede seguir desde el enunciado hasta su implementación y su prueba.

## Conclusión

La IA aceleró la escritura de código y documentación. Las decisiones de stack, arquitectura, estructura, alcance y convenciones fueron mías, y en varios puntos la propuesta inicial de la IA tuvo que corregirse: tendía a agregar capas, documentos y dependencias que el problema no necesitaba, y algunas salidas de las herramientas (generador de NestJS, migración de TypeORM, prueba de concurrencia) eran incorrectas aunque parecieran funcionar. Revisar cada paso antes del commit fue lo que permitió detectarlo.
