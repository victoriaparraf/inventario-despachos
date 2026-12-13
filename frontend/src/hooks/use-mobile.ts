import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const CONSULTA = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

function suscribirse(avisar: () => void) {
  const mql = window.matchMedia(CONSULTA);
  mql.addEventListener("change", avisar);
  return () => mql.removeEventListener("change", avisar);
}

/**
 * true si la pantalla es angosta (menos de 768 px). Lo usa el menú lateral para
 * abrirse como panel en móvil. useSyncExternalStore lee matchMedia sin pasar por
 * un efecto; en el servidor se asume escritorio.
 */
export function useIsMobile() {
  return React.useSyncExternalStore(
    suscribirse,
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  );
}
