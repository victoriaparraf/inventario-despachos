# Imagen de la web. Igual que la del backend: dos etapas, una para compilar y
# otra, más chica, para ejecutar.
#
# Usa node:24-slim (Debian) y no node:24-alpine como el backend: en Alpine la
# compilación del CSS falla, porque Turbopack no logra cargar el binario nativo de
# lightningcss (lo usa Tailwind) para musl, la librería C de Alpine.

# --- Etapa 1: compilar ---
FROM node:24-slim AS construccion
WORKDIR /app

# Primero solo package*.json: si no cambian, Docker reutiliza la capa de npm ci.
COPY package.json package-lock.json ./
RUN npm ci

# Dirección de la API que usará el NAVEGADOR. Las variables NEXT_PUBLIC_ se
# escriben dentro del JavaScript al compilar, así que se fijan aquí (build arg)
# y no al arrancar el contenedor. Cambiarla exige volver a construir la imagen.
ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

COPY next.config.ts tsconfig.json ./
COPY src ./src
# public/ puede no existir en el repositorio (git no guarda carpetas vacías).
RUN mkdir -p public \
 && npm run build

# --- Etapa 2: ejecutar ---
FROM node:24-slim
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app

# output: "standalone" deja en .next/standalone un server.js con solo las
# dependencias que usa. Los archivos estáticos (.next/static y public) hay que
# copiarlos aparte, como indica la documentación de Next.js.
COPY --from=construccion --chown=node:node /app/.next/standalone ./
COPY --from=construccion --chown=node:node /app/.next/static ./.next/static
COPY --from=construccion --chown=node:node /app/public ./public

# No ejecutar como root dentro del contenedor.
USER node
EXPOSE 3000

# HOSTNAME=0.0.0.0 hace que escuche en todas las interfaces del contenedor (si
# no, solo dentro de él y Docker no podría publicar el puerto).
CMD ["node", "server.js"]
