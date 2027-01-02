/** Lo que la persona eligió y se respeta en la próxima visita. */
type Eleccion =
  'sin-sirio' | 'en-silencio' | 'sin-lluvia' | 'moto-desde-los-ojos' | 'otra-vista-a-pie';

/** `escena` es la última imagen de la carga, para no repetirla. */
type Guardado = 'personaje' | 'otros' | 'escena';

/** En una ventana privada el navegador puede negar el almacenamiento: ahí la elección dura la visita. */
export function eligio(cual: Eleccion): boolean {
  try {
    return localStorage.getItem(cual) !== null;
  } catch {
    return false;
  }
}

export function recordar(cual: Eleccion, si: boolean): void {
  try {
    if (si) localStorage.setItem(cual, 'si');
    else localStorage.removeItem(cual);
  } catch {
    // Sin almacenamiento no hay dónde recordarlo.
  }
}

/** Lo que se guardó con `guardar`, o nada si no hay o está dañado. Pudo cambiarlo cualquiera: hay que revisarlo. */
export function leerGuardado(cual: Guardado): unknown {
  try {
    return JSON.parse(localStorage.getItem(cual) ?? 'null');
  } catch {
    return null;
  }
}

/** Sin dato, lo borra. */
export function guardar(cual: Guardado, dato?: object | string): void {
  try {
    if (dato) localStorage.setItem(cual, JSON.stringify(dato));
    else localStorage.removeItem(cual);
  } catch {
    // Dura la visita.
  }
}
