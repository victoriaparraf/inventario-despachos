# Imagen de la API. Dos etapas: la primera compila con todas las dependencias;
# la segunda solo lleva lo necesario para ejecutar (más chica y sin herramientas de desarrollo).

# --- Etapa 1: compilar ---
FROM node:24-alpine AS construccion
WORKDIR /app

# Primero solo package*.json: si no cambian, Docker reutiliza la capa de npm ci.
COPY package.json package-lock.json ./
RUN npm ci

COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build \
 && npm prune --omit=dev

# --- Etapa 2: ejecutar ---
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY --from=construccion /app/package.json ./
COPY --from=construccion /app/node_modules ./node_modules
COPY --from=construccion /app/dist ./dist

# No ejecutar como root dentro del contenedor.
USER node
EXPOSE 3001

# Al arrancar: 1) aplica las migraciones pendientes, 2) carga el seed (no hace nada
# si ya hay productos) y 3) levanta la API. exec hace que node reciba las señales
# de parada de Docker y cierre las conexiones ordenadamente.
CMD ["sh", "-c", "node node_modules/typeorm/cli.js migration:run -d dist/comun/infraestructura/database/data-source.js && node dist/comun/infraestructura/database/seed.js && exec node dist/main"]
