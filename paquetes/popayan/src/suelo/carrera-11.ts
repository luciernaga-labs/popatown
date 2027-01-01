import { crearProyeccion, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { CESPED, coordenada, type Metros, zona } from './humilladero.ts';
import { ANDEN_DE_LA_MONEDA, JUNTO_AL_EDIFICIO } from './occidente.ts';
import { EN_LA_CALZADA } from './pintura.ts';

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

/** Un punto a cada tantos metros del bordillo oriental de la calle: los negativos quedan hacia la calzada. */
type Borde = readonly [z: number, alMuro: number];

/** Metros que el andén le gana a la calle, y hasta dónde llega donde se ensancha. */
const GANA = 0.6;
const ENSANCHA = 2.7;
/** Por `z`, dónde empieza y termina la curva con que se ensancha. */
const CURVA = { desde: -261.2, hasta: -256.6 } as const;

/**
 * El bordillo nuevo, del sur al norte. La curva y la bahía se ven en dos fotos propias de diciembre de 2026, a menos de
 * veinte metros; dónde termina la bahía por el norte y cómo se angosta el andén en la calle 4 son estimados.
 */
const ORILLA: readonly Borde[] = [
  [-202, 0],
  [-208, -1.4],
  [-215, -2.4],
  [-222, -ENSANCHA],
  ...Array.from({ length: 9 }, (_, i): Borde => {
    const parte = i / 8;
    const cierra = (1 + Math.cos(parte * Math.PI)) / 2;
    return [CURVA.hasta + (CURVA.desde - CURVA.hasta) * parte, -GANA - (ENSANCHA - GANA) * cierra];
  }),
  [-294, -GANA],
  [-299, 0],
];
const PUNTAS = { sur: -202, norte: -299 } as const;

/** De un borde al otro. Ninguno se sale del bordillo. */
const entreBordes = (
  en: ReturnType<typeof enLaAceraOriental>,
  desde: number,
  hasta: number,
): Metros[] => [
  ...ORILLA.map(([z, orilla]) => en(z, Math.max(orilla, desde))),
  ...ORILLA.toReversed().map(([z, orilla]) => en(z, Math.max(orilla, hasta))),
];

const ROJIZA = 0x8f7a72;
const GRIS = 0x938d83;
/**
 * Lo que va sobre las baldosas de surcos, del bordillo hacia el edificio: dos guías táctiles y, entre ellas, tres
 * baldosas rojizas de ondas. Donde el andén se ensancha siguen más ondas hasta el bordillo.
 */
const FRANJAS = [
  {
    id: 'ondas-de-afuera',
    desde: -ENSANCHA,
    hasta: -0.45,
    cual: 'baldosa-de-ondas',
    color: ROJIZA,
  },
  { id: 'guia-de-afuera', desde: -0.45, hasta: -0.05, cual: 'baldosa-de-botones', color: 0x87827a },
  { id: 'ondas', desde: -0.05, hasta: 1.15, cual: 'baldosa-de-ondas', color: ROJIZA },
  { id: 'guia', desde: 1.15, hasta: 1.55, cual: 'baldosa-de-botones', color: 0x87827a },
] as const;

/** El andén de la Casa de la Moneda, su bahía de concreto y el hueco de tierra junto al bordillo. */
export function andenDeLaMoneda(vias: readonly Via[]): Suelo[] {
  const en = enLaAceraOriental(vias);
  const dibujo = (cual: string, alMuro: number) => ({
    cual,
    eje: [en(PUNTAS.sur, alMuro), en(PUNTAS.norte, alMuro)].map(coordenada),
  });
  const enBahia = ORILLA.filter(([z]) => z <= CURVA.hasta);
  const HUECO = { desde: -247.5, hasta: -255.8, afuera: -2.5, adentro: -1.75 };
  return [
    // De andén: la calle se abre paso. Lo demás es de piedra porque le quita campo a ella.
    zona('anden-de-la-moneda', 'anden', ANDEN_DE_LA_MONEDA, {
      color: GRIS,
      dibujo: dibujo('baldosa-de-surcos', 1.55),
    }),
    ...FRANJAS.map(({ id, desde, hasta, cual, color }) =>
      zona(`anden-de-la-moneda-${id}`, 'piedra', entreBordes(en, desde, hasta), {
        color,
        dibujo: dibujo(cual, hasta),
      }),
    ),
    zona('piso-junto-a-la-moneda', 'piedra', JUNTO_AL_EDIFICIO, { color: 0x9d9a92 }),
    zona(
      'bahia-de-la-moneda',
      'calzada',
      [
        ...enBahia.map(([z, orilla]) => en(z, orilla)),
        en(-294, -ENSANCHA),
        en(CURVA.hasta, -ENSANCHA),
      ],
      { nivel: EN_LA_CALZADA.nivel, color: 0xa9a69c },
    ),
    zona(
      'tierra-de-la-moneda',
      'tierra',
      [
        en(HUECO.desde, HUECO.afuera),
        en(HUECO.hasta, HUECO.afuera),
        en(HUECO.hasta, HUECO.adentro),
        en(HUECO.desde, HUECO.adentro),
      ],
      { nivel: -0.08, color: 0x6b5f50 },
    ),
  ];
}

/** La cara del colegio Hogar Madre de Dios que mira a la carrera 11: la de la puerta roja. */
export const FRENTE_DEL_COLEGIO: readonly [Metros, Metros] = [
  [-415.97, -189.71],
  [-407.69, -186.64],
];

/**
 * La losa de la diagonal, que da la vuelta con la esquina del colegio. El andén de una cuadra se corta a escuadra donde
 * acaba su eje, y aquí eso caía en la mitad de la puerta. Que siga la misma losa es estimado.
 */
export function andenDelColegio(): Suelo {
  const [a, b] = FRENTE_DEL_COLEGIO;
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uz] = [(b[0] - a[0]) / largo, (b[1] - a[1]) / largo];
  const haciaLaCalle = ([x, z]: Metros, metros: number): Metros => [
    x + uz * metros,
    z - ux * metros,
  ];
  // Entra un poco bajo el muro y se pasa a la calzada, que se abre paso.
  const contorno = [
    haciaLaCalle(a, -0.5),
    haciaLaCalle(b, -0.5),
    haciaLaCalle(b, 3),
    haciaLaCalle(a, 3),
  ];
  return zona('anden-del-colegio', 'anden', contorno, {
    dibujo: { cual: 'losa', eje: [a, b].map(coordenada) },
  });
}

/** Metros del bordillo a la franja de pasto, y su ancho. */
const PASTO = { desde: -309, hasta: -331, delBordillo: 0.3, ancho: 0.9 } as const;

/** La que hay entre el bordillo y el adoquín frente al parqueadero, en fotos de 2017. Su ancho es estimado. */
export function antejardinDelParqueadero(vias: readonly Via[]): Suelo[] {
  const en = enLaAceraOriental(vias);
  const { desde, hasta, delBordillo } = PASTO;
  const adentro = delBordillo + PASTO.ancho;
  return [
    zona(
      'antejardin-del-parqueadero',
      'pasto',
      [en(desde, delBordillo), en(hasta, delBordillo), en(hasta, adentro), en(desde, adentro)],
      CESPED,
    ),
  ];
}
