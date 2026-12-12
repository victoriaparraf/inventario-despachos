"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Hook para pedir datos al abrir una pantalla.
 * El nombre empieza con "use" a propósito: React exige ese prefijo para reconocer
 * una función como hook y verificar que se use bien (por eso no es "usarDatos").
 *
 * Devuelve los tres estados que toda pantalla debe mostrar (arquitectura, vista
 * del frontend): cargando, error o los datos. Y `recargar` para pedirlos de nuevo
 * después de una acción.
 *
 * Uso:
 *   const { datos, error, cargando } = useDatos(api.obtenerDashboard);
 *
 * Importante: la función `cargar` debe ser siempre la misma entre renders
 * (una función de `api`, o envuelta en useCallback); si no, pediría sin parar.
 */
export function useDatos<T>(cargar: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  // Cambiar este número es la forma de decir "vuelve a pedir los datos".
  const [version, setVersion] = useState(0);

  // useEffect corre DESPUÉS de que la pantalla aparece en el navegador: ahí se
  // piden los datos. Se vuelve a ejecutar cuando cambia algo de [cargar, version].
  useEffect(() => {
    // Si la pantalla se cierra (o se vuelve a pedir) antes de que llegue la
    // respuesta, esa respuesta vieja se ignora.
    let vigente = true;
    cargar()
      .then((resultado) => {
        if (!vigente) return;
        setDatos(resultado);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!vigente) return;
        setError(
          e instanceof Error ? e.message : "Ocurrió un error inesperado.",
        );
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [cargar, version]);

  const recargar = useCallback(() => {
    setCargando(true);
    setVersion((v) => v + 1);
  }, []);

  return { datos, error, cargando, recargar };
}
