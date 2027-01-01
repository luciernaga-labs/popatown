import type { Donde } from '@popatown/core/escena';

/** Milisegundos que hay que seguir ahí para que se diga: así no salta uno por cada esquina que se cruza corriendo. */
const SE_QUEDA = 900;
const A_LA_VISTA = 3500;

/** `Parque Caldas`, `Calle 4, entre carreras 7 y 8` o `Calle 5 con carrera 11`. */
export function decirDonde({ nombre, entre = [] }: Donde): string {
  const [una, otra] = entre.map((calle) => calle.charAt(0).toLowerCase() + calle.slice(1));
  if (!una) return nombre;
  if (!otra) return `${nombre} con ${una}`;
  const [clase = '', ...suyo] = una.split(' ');
  const [claseDeOtra, ...deOtra] = otra.split(' ');
  if (clase !== claseDeOtra) {
    // Donde una carrera empalma con otra, lo que ubica es la calle.
    const suClase = `${nombre.split(' ')[0]} `.toLowerCase();
    return `${nombre} con ${una.startsWith(suClase) ? otra : una}`;
  }
  const numeros = [suyo.join(' '), deOtra.join(' ')].sort((a, b) =>
    a.localeCompare(b, 'es', { numeric: true }),
  );
  return `${nombre}, entre ${clase}s ${numeros.join(' y ')}`;
}

export interface LetreroDeLugar {
  /** Anota dónde se está. Lo dice un momento después, si sigue ahí. */
  llegar(donde: Donde | undefined): void;
  /** Empieza a mostrarlos, con el lugar de ahora. Antes solo los anota. */
  empezar(): void;
}

/** Dice el lugar al que se llega y lo quita solo. No repite el último que dijo. */
export function crearLetrero(mostrar: (texto: string | undefined) => void): LetreroDeLugar {
  let empezado = false;
  let ahora: string | undefined;
  let dicho: string | undefined;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let quitar: ReturnType<typeof setTimeout> | undefined;

  const decir = () => {
    if (!empezado || ahora === undefined || ahora === dicho) return;
    dicho = ahora;
    mostrar(dicho);
    clearTimeout(quitar);
    quitar = setTimeout(() => mostrar(undefined), A_LA_VISTA);
  };
  const esperar = () => {
    clearTimeout(espera);
    espera = setTimeout(decir, SE_QUEDA);
  };
  return {
    llegar(donde) {
      ahora = donde && decirDonde(donde);
      esperar();
    },
    empezar() {
      empezado = true;
      esperar();
    },
  };
}
