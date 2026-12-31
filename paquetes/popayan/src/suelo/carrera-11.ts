import { crearProyeccion, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { CESPED, type Metros, zona } from './humilladero.ts';

// La carrera 11, de la calle 6 al puente del río Molino. Alejandro (31-dic-2026) avisó que es mucho más ancha que los
// seis metros del mapa. El campo entre casas sale de OpenStreetMap; la calzada, de comparar los bordillos con un carro
// de medida conocida en fotos de Mapillary de kaxtillo (2016 y 2017), con ±10 %. Pasa un carro por sentido y
// se parquea a los dos lados. La diagonal de la calle 5 a la 4 va en `calles.ts`. En metros desde el parque.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const HASTA_LA_CALLE_5 = 'via-556761233';
const POR_LA_MONEDA = 'via-239222620';
const DIAGONAL = 'via-713160687';

const ANCHOS: Readonly<Record<string, number>> = {
  [HASTA_LA_CALLE_5]: 10,
  [DIAGONAL]: 6.8,
  [POR_LA_MONEDA]: 12,
  // La bajada al puente y el puente. Estimado: de ahí en adelante son dos calzadas de 4,9.
  'via-531822131': 10,
  'via-531822130': 9.8,
};

/** Lo que se le pide a `enderezarCalles`, para que le busque campo. */
export const viasDeLaCarrera11: Readonly<Record<string, Partial<Via>>> = Object.fromEntries(
  Object.entries(ANCHOS)
    .filter(([id]) => id !== DIAGONAL)
    .map(([id, ancho]) => [id, { ancho }]),
);

/**
 * Metros que se corre la calzada a la derecha de su trazado, al empezar y al terminar cada pedazo. Así quedan los
 * andenes de las fotos: unos dos metros frente a las casas y el ancho al lado de la Casa de la Moneda.
 */
const CORRE: Readonly<Record<string, readonly [alEmpezar: number, alTerminar: number]>> = {
  [POR_LA_MONEDA]: [1.7, 0],
};
/** Metros del cruce a donde la calzada ya va corrida: adentro del cruce no se nota. */
const BOCA = 5;

function correr(linea: readonly Punto[], [alEmpezar, alTerminar]: readonly [number, number]) {
  const [a, b] = [linea[0], linea.at(-1)];
  if (!a || !b) return [...linea];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [ux, uz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  const en = (avance: number, metros: number): Punto => ({
    x: a.x + ux * avance - uz * metros,
    z: a.z + uz * avance + ux * metros,
  });
  return [a, en(BOCA, alEmpezar), en(largo - BOCA, alTerminar), b];
}

const idEntero = (id: string) => id.replace(/\/\d+$/, '');

/**
 * Va después de enderezar: esa cuenta no deja que una calle cambie más de dos metros de una cuadra a la otra, y
 * esta pasa de 6,8 en la diagonal a 12 en la Casa de la Moneda. Los pedazos que quedan igual de anchos se vuelven a
 * unir: partidos, dejan una rendija de bordillo en la esquina.
 */
export function ensancharLaCarrera11(vias: readonly Via[]): Via[] {
  const nuevas: Via[] = [];
  for (const via of vias) {
    const ancho = ANCHOS[idEntero(via.id)];
    if (ancho === undefined) {
      nuevas.push(via);
      continue;
    }
    const corre = CORRE[via.id];
    const trazado = corre ? correr(via.trazado.map(aMetros), corre).map(aCoordenada) : via.trazado;
    const anterior = nuevas.at(-1);
    if (anterior && idEntero(anterior.id) === idEntero(via.id))
      nuevas[nuevas.length - 1] = {
        ...anterior,
        trazado: [...anterior.trazado, ...trazado.slice(1)],
      };
    else nuevas.push({ ...via, ancho, trazado });
  }
  return nuevas;
}

/**
 * Un sitio al frente de la Casa de la Moneda o de su parqueadero: en esa `z` y a esos metros del bordillo oriental.
 * Así lo que va en el andén se mueve con la calle.
 */
export function enLaAceraOriental(vias: readonly Via[]) {
  const via = vias.find(({ id }) => id === POR_LA_MONEDA);
  const eje = (via?.trazado ?? []).map(aMetros);
  return (z: number, alMuro: number): Metros => {
    // Va hacia el norte: la z siempre baja.
    const i = eje.findIndex((b, k) => k > 0 && b.z <= z);
    const [a, b] = [eje[i - 1], eje[i]];
    if (!via || !a || !b) throw new Error(`La carrera 11 no pasa por z = ${z}`);
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const parte = (z - a.z) / (b.z - a.z);
    const lejos = via.ancho / 2 + alMuro;
    return [
      a.x + (b.x - a.x) * parte - ((b.z - a.z) / largo) * lejos,
      z + ((b.x - a.x) / largo) * lejos,
    ];
  };
}

/**
 * La franja de pasto entre el bordillo y el adoquín: de qué `z` a qué `z` va y su ancho. Se corta en las entradas y es
 * angosta donde el andén lo es, para que quede por dónde caminar.
 */
const ANTEJARDINES = [
  { desde: -205, hasta: -238, ancho: 0.6 },
  { desde: -256, hasta: -270, ancho: 0.9 },
  { desde: -309, hasta: -331, ancho: 0.9 },
] as const;
/** Metros del bordillo a la franja. */
const DEL_BORDILLO = 0.3;

/** Se ven en fotos de 2016 y 2017, con plantas. Su ancho y dónde se cortan son estimados. */
export function antejardinesDeLaMoneda(vias: readonly Via[]): Suelo[] {
  const en = enLaAceraOriental(vias);
  return ANTEJARDINES.map(({ desde, hasta, ancho }, i) => {
    const adentro = DEL_BORDILLO + ancho;
    return zona(
      `antejardin-de-la-moneda-${i + 1}`,
      'pasto',
      [en(desde, DEL_BORDILLO), en(hasta, DEL_BORDILLO), en(hasta, adentro), en(desde, adentro)],
      CESPED,
    );
  });
}
