# Limitaciones, deuda técnica y mejoras pendientes

Listado que pide la sección 11 del enunciado. La sección 12 valora *priorizar funcionalidades considerando el tiempo disponible*: este documento dice qué se dejó fuera, **por qué** y **cómo lo abordaría**.

## Criterio de priorización

Con 16 horas, el tiempo se invirtió en este orden:

1. **Lo que el enunciado señala como problema central:** consistencia ante concurrencia (RN-08), disponible nunca negativo (RN-01) y operaciones repetidas sin duplicados (RN-10). Está resuelto en la base de datos y cubierto por pruebas contra PostgreSQL real.
2. **Todos los requerimientos funcionales** (RF-01 a RF-12), las cuatro pruebas obligatorias y la prueba de concurrencia.
3. **Documentación y ejecución con un solo comando** (`docker compose up --build`).

Lo que no aportaba a esos tres puntos se dejó documentado como mejora, siguiendo YAGNI.

## Estado de los requerimientos

Todos los requerimientos funcionales del enunciado están implementados, tanto en la API como en la interfaz web. No quedó ningún requerimiento pendiente. Lo que sigue son límites del alcance elegido y mejoras.

## Limitaciones funcionales (decisiones de alcance)

| Limitación | Por qué | Cómo lo abordaría |
| --- | --- | --- |
| No hay alta ni edición de productos; se cargan con el seed (D-08) | Ningún RF la pide y el enunciado sí pide datos de prueba | `POST /productos` que cree el producto y su existencia en cero en una transacción, más un formulario en la web |
| No se puede corregir una entrada mal cargada (D-04) | Los movimientos son inmutables por RN-09 | Un nuevo tipo de movimiento `AJUSTE` (positivo o negativo) con motivo obligatorio, sin editar ni borrar el original |
| No hay salidas por merma, daño o vencimiento (D-05) | Fuera de los RF | Mismo mecanismo de `AJUSTE`, con su propio motivo |
| Una solicitud confirmada no se edita: se cancela y se crea otra (D-01) | Recalcular reservas en caliente es justo donde nace la inconsistencia del problema | Si el negocio lo pide: una operación "modificar confirmada" que, en una transacción, libere las reservas anteriores y reserve las nuevas con los mismos bloqueos |
| No hay despacho parcial (D-02) | El enunciado habla de despachar solicitudes, no renglones | Cantidad despachada por renglón y un estado intermedio "Despachada parcialmente" |
| Una cancelada no se reactiva (D-15) | Simplifica la máquina de estados | Una transición Cancelada → Borrador agregada a la tabla `TRANSICIONES`, sin efecto en inventario |
| Un solo almacén | YAGNI; el diseño está preparado (pregunta 08 del [cuestionario](cuestionario-dominio.md)) | Tabla `almacen` y `almacen_id` en existencia, movimientos y renglones |
| Sin autenticación ni usuarios; el solicitante es un texto libre (D-11) | Fuera de alcance por enunciado | Autenticación con JWT y roles (operador, encargado, supervisor); guardar el usuario en movimientos e historial |

## Deuda técnica

| Deuda | Impacto | Cómo lo resolvería |
| --- | --- | --- |
| **Sin paginación** en listados de productos, solicitudes y movimientos | Con miles de registros, las respuestas crecen sin límite | Parámetros `pagina` y `tamano` (o cursor por fecha) en los repositorios y controles de paginación en la web |
| **Búsqueda de productos sin índice** (`ILIKE '%texto%'`) | Con pocos productos no se nota; con muchos sería un recorrido completo de la tabla | Índice trigram (`pg_trgm`) sobre código y nombre; un índice sobre `lower(nombre)` no sirve para búsquedas "contiene" |
| **Sin `lock_timeout`** | Si una transacción se colgara con filas bloqueadas, las demás esperarían indefinidamente | Configurar `SET lock_timeout` por transacción y traducir su error a 409 "inténtalo de nuevo" |
| **Las claves de idempotencia de entradas no caducan** | Ocupan espacio para siempre en `movimiento_inventario` | Con mucho volumen, moverlas a una tabla propia con fecha y limpiarlas pasado un plazo |
| **Solicitudes usa directamente los repositorios de existencias y movimientos** que exporta el módulo de inventario | Acopla los dos módulos más de lo ideal: un cambio en esos repositorios afecta a solicitudes | Un servicio de inventario (por ejemplo, `ReservarExistencias`) como única puerta de entrada desde otros módulos |
| **El frontend repite la tabla de acciones por estado** (`lib/acciones-solicitud.ts`) | Si cambia una transición hay que tocar dos lugares; si se olvida, la API igual responde 409 | Que la API devuelva en cada solicitud las acciones permitidas, calculadas por la entidad `Solicitud` |
| **Los cambios de otros operadores no se ven en tiempo real** | Un operador puede intentar confirmar algo que otro ya tomó. La consistencia no se rompe (la API responde 409 y la pantalla se recarga), pero la experiencia empeora | Refresco periódico en las pantallas de detalle o notificaciones por WebSocket |
| **Dashboard calculado en cada petición** | Con mucho tráfico serían cinco consultas por visita | Caché corta (pocos segundos) o vistas materializadas |
| **La URL de la API se fija al compilar el frontend** (`NEXT_PUBLIC_API_URL`) | Cambiar el puerto de la API exige reconstruir la imagen | Servir la configuración en tiempo de ejecución o pasar las llamadas por un proxy del propio Next.js |
| **Imágenes base distintas** (`node:24-alpine` en el backend, `node:24-slim` en el frontend) | En Alpine, la compilación de CSS de Tailwind (`lightningcss`) falla; se documentó en el Dockerfile | Revisar en cada actualización de Next.js si se puede unificar |

## Pruebas y calidad

| Pendiente | Situación actual | Mejora |
| --- | --- | --- |
| Pruebas del frontend | El enunciado (sección 9) pide pruebas de las reglas de negocio, y esas viven en el backend: las cuatro obligatorias y la de concurrencia están cubiertas ahí. El frontend se verificó manualmente en escritorio y móvil; el lint, la comprobación de tipos y el build pasan | Vitest + Testing Library, empezando por lo que más riesgo tiene en la interfaz: **1)** `EditorRenglones`, que al quitar una fila del medio cada fila conserve su producto y su cantidad (la clave estable por renglón) y que no deje elegir dos veces el mismo producto; **2)** `DialogoConfirmacion`, que cancelar o despachar no llame a la API hasta confirmar, y que Esc o "Volver" no ejecuten nada; **3)** `FormularioEntrada`, que un reintento tras un error reenvíe la misma clave de idempotencia y que tras un éxito se genere otra. Después, una revisión automática de accesibilidad con axe y un recorrido end-to-end con Playwright (crear, confirmar, despachar) |
| Integración continua | Las pruebas se corren localmente | Un flujo de GitHub Actions con un servicio PostgreSQL que ejecute lint, pruebas unitarias y e2e en cada push |
| Carga real de concurrencia | La prueba usa dos peticiones simultáneas, que es lo que pide el enunciado | Una prueba de carga (por ejemplo, k6) con decenas de operadores sobre el mismo producto para medir tiempos de espera |

## Operación (fuera de alcance por enunciado)

No se exige despliegue en la nube. Para llevarlo a producción haría falta: credenciales fuera del repositorio (gestor de secretos), HTTPS, registros estructurados con un identificador por petición, métricas, copias de seguridad de la base y límite de peticiones por cliente.
