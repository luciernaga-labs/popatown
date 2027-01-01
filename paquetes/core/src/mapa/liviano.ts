import { type CifrasPartidas, escribirPartidas, leerPartidas } from './cifras.ts';

/** Lo que cabe en un JSON. */
export type Dato =
  string | number | boolean | null | readonly Dato[] | { readonly [clave: string]: Dato };

type Pareja = readonly [number, number];

/** Un mapa con sus coordenadas aparte: escritas como texto corto comprimen a la mitad. */
export interface MapaLiviano {
  /** El mapa igual que antes, con una seña en cada sitio donde iban coordenadas: `[0]` es una y `[-4]` una lista de cuatro. */
  readonly esqueleto: Dato;
  /** Por cuánto se multiplican las coordenadas para que queden enteras. */
  readonly escala: number;
  /** De dos en dos, lo que cambia cada coordenada desde la anterior, en el orden del esqueleto. */
  readonly cifras: CifrasPartidas;
}

const UNA = 0;
/** Más allá de esto, un número ya no cabe exacto. */
const DECIMALES_MAXIMOS = 9;

const esLista = (dato: Dato): dato is readonly Dato[] => Array.isArray(dato);
const esPareja = (dato: Dato): dato is Pareja =>
  esLista(dato) && dato.length === 2 && dato.every((uno) => typeof uno === 'number');
const esListaDeParejas = (dato: Dato): dato is readonly Pareja[] =>
  esLista(dato) && dato.length > 0 && dato.every(esPareja);

/** Cambia cada lista u objeto por dentro, en orden. */
function recorrer(dato: Dato, cambiar: (dato: Dato) => Dato): Dato {
  if (esLista(dato)) return dato.map(cambiar);
  if (typeof dato !== 'object' || dato === null) return dato;
  return Object.fromEntries(Object.entries(dato).map(([clave, suyo]) => [clave, cambiar(suyo)]));
}

/** La seña que hay en ese sitio del esqueleto, si es una. */
function senaDe(dato: Dato): number | undefined {
  if (!esLista(dato) || dato.length !== 1) return undefined;
  const [sena] = dato;
  return typeof sena === 'number' && sena <= UNA ? sena : undefined;
}

export function escribirMapa(mapa: Dato): MapaLiviano {
  const parejas: Pareja[] = [];
  const quitar = (dato: Dato): Dato => {
    if (senaDe(dato) !== undefined) {
      throw new Error(`${JSON.stringify(dato)} se confundiría con una seña`);
    }
    if (esPareja(dato)) {
      parejas.push(dato);
      return [UNA];
    }
    if (esListaDeParejas(dato)) {
      parejas.push(...dato);
      return [-dato.length];
    }
    return recorrer(dato, quitar);
  };
  const esqueleto = quitar(mapa);
  const escala = escalaDe(parejas.flat());
  const cambios = parejas.flatMap((pareja, i) =>
    pareja.map(
      (numero, eje) =>
        Math.round(numero * escala) - Math.round((parejas[i - 1]?.[eje] ?? 0) * escala),
    ),
  );
  return { esqueleto, escala, cifras: escribirPartidas(cambios) };
}

/** El mismo mapa que recibió `escribirMapa`, número por número. */
export function leerMapa({ esqueleto, escala, cifras }: MapaLiviano): Dato {
  const cambios = leerPartidas(cifras);
  let [siguiente, x, y] = [0, 0, 0];
  const leerUna = (): Pareja => {
    x += cambios[siguiente++] ?? 0;
    y += cambios[siguiente++] ?? 0;
    return [x / escala, y / escala];
  };
  const poner = (dato: Dato): Dato => {
    const sena = senaDe(dato);
    if (sena === undefined) return recorrer(dato, poner);
    return sena === UNA ? leerUna() : Array.from({ length: -sena }, leerUna);
  };
  return poner(esqueleto);
}

/** La menor potencia de diez que no pierde ni un decimal. */
function escalaDe(numeros: readonly number[]): number {
  for (let decimales = 0; decimales <= DECIMALES_MAXIMOS; decimales++) {
    const escala = 10 ** decimales;
    if (numeros.every((numero) => Math.round(numero * escala) / escala === numero)) return escala;
  }
  throw new Error(`Hay coordenadas con más de ${DECIMALES_MAXIMOS} decimales`);
}
