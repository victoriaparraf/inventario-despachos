/**
 * Variables de entorno que necesita la API, ya validadas y con su tipo.
 * Los nombres POSTGRES_* son los mismos que usa el contenedor de la base,
 * así un solo .env sirve para Docker Compose y para el backend.
 */
export interface Entorno {
  PORT: number;
  DB_HOST: string;
  DB_PORT: number;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_DB: string;
  /** Origen del frontend al que se le permite llamar a la API desde el navegador (CORS). */
  FRONTEND_URL: string;
}

const REQUERIDAS = [
  'DB_HOST',
  'DB_PORT',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DB',
] as const;

const PUERTO_API_POR_DEFECTO = 3001;
const FRONTEND_URL_POR_DEFECTO = 'http://localhost:3000';

/**
 * Falla al arrancar si falta una variable o un puerto no es un número válido.
 * Es mejor detenerse con un mensaje claro que arrancar y fallar en la primera consulta.
 */
export function validarEntorno(config: Record<string, unknown>): Entorno {
  const faltantes = REQUERIDAS.filter((nombre) => !config[nombre]);
  if (faltantes.length > 0) {
    throw new Error(
      `Faltan variables de entorno: ${faltantes.join(', ')}. Copia .env.example a .env en la raíz del repositorio.`,
    );
  }

  return {
    PORT: leerPuerto('PORT', config.PORT ?? PUERTO_API_POR_DEFECTO),
    DB_HOST: String(config.DB_HOST),
    DB_PORT: leerPuerto('DB_PORT', config.DB_PORT),
    POSTGRES_USER: String(config.POSTGRES_USER),
    POSTGRES_PASSWORD: String(config.POSTGRES_PASSWORD),
    POSTGRES_DB: String(config.POSTGRES_DB),
    FRONTEND_URL: String(config.FRONTEND_URL ?? FRONTEND_URL_POR_DEFECTO),
  };
}

function leerPuerto(nombre: string, valor: unknown): number {
  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error(
      `La variable ${nombre} debe ser un puerto válido y vale "${String(valor)}".`,
    );
  }
  return puerto;
}
