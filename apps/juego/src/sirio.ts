const CLAVE = 'sin-sirio';

/** En una ventana privada el navegador puede negar el almacenamiento: ahí la elección dura la visita. */
export function vaSinSirio(): boolean {
  try {
    return localStorage.getItem(CLAVE) !== null;
  } catch {
    return false;
  }
}

export function recordarSinSirio(sin: boolean): void {
  try {
    if (sin) localStorage.setItem(CLAVE, 'si');
    else localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento no hay dónde recordarlo.
  }
}
